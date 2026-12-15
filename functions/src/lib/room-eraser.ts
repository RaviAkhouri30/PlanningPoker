import { type DocumentReference, type Firestore } from 'firebase-admin/firestore';
import {
  EMPTY,
  type Observable,
  concat,
  defer,
  filter,
  from,
  ignoreElements,
  map,
  mergeMap,
} from 'rxjs';
import { CONCURRENCY, DELETED_ROOMS } from './cleanup.constants.js';

/**
 * Finishes deleting a room. Firestore keeps a deleted document's subcollections, so the people,
 * stories, rounds and votes under the room, and its join code, have to be deleted too. The room's
 * `deletedRooms` marker goes last: until then nobody can create the room again (ADR-0016).
 * Safe to run twice: a retry finds nothing left.
 *
 * @param db The database.
 * @param roomId The room that was deleted.
 * @param code The room's join code, or anything else when it had none.
 * @returns Completes once everything is gone.
 */
export function eraseRoom(db: Firestore, roomId: string, code: unknown): Observable<never> {
  return concat(
    typeof code === 'string' && code !== '' ? eraseCode(db, roomId, code) : EMPTY,
    defer(() => db.recursiveDelete(db.collection('rooms').doc(roomId))),
    defer(() => db.collection(DELETED_ROOMS).doc(roomId).delete()),
  ).pipe(ignoreElements());
}

/** Deletes the code only while it still points at this room. */
function eraseCode(db: Firestore, roomId: string, code: string): Observable<unknown> {
  const reference = db.collection('roomCodes').doc(code);
  return defer(() => reference.get()).pipe(
    filter((snapshot) => snapshot.get('roomId') === roomId),
    mergeMap(() => reference.delete()),
  );
}

/**
 * Deletes the votes of someone who left a room, in every round, revealed or not. If they have
 * already joined again, only the votes from before their new seat go. That is read from the seat,
 * not from the event: an event's time can be rounded down to before the last vote.
 *
 * @param db The database.
 * @param roomId The room they left.
 * @param uid Who left.
 * @returns Completes once their votes are gone.
 */
export function eraseVotes(db: Firestore, roomId: string, uid: string): Observable<never> {
  const room = db.collection('rooms').doc(roomId);
  return defer(() => room.collection('participants').doc(uid).get()).pipe(
    map((seat) => (seat.exists ? millisOf(seat.get('joinedAt')) : Infinity)),
    // listDocuments, not a query: a round that was never revealed has votes but no document.
    mergeMap((before) =>
      defer(() => room.collection('rounds').listDocuments()).pipe(
        mergeMap((rounds) => from(rounds)),
        // mergeMap: rounds are independent, so a few are cleared at a time.
        mergeMap((round) => eraseVote(round.collection('votes').doc(uid), before), CONCURRENCY),
      ),
    ),
    ignoreElements(),
  );
}

function eraseVote(vote: DocumentReference, before: number): Observable<unknown> {
  return defer(() => vote.get()).pipe(
    filter((snapshot) => snapshot.exists && millisOf(snapshot.get('castAt')) < before),
    // The precondition keeps a vote changed since it was read: they are back. The retry sorts it out.
    mergeMap((snapshot) =>
      vote.delete(snapshot.updateTime === undefined ? {} : { lastUpdateTime: snapshot.updateTime }),
    ),
  );
}

/** @returns A stored timestamp in ms since the epoch; 0 when it is missing or something else. */
export function millisOf(value: unknown): number {
  return typeof value === 'object' && value !== null && 'toMillis' in value
    ? (value as { toMillis: () => number }).toMillis()
    : 0;
}
