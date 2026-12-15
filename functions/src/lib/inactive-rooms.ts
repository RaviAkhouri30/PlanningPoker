import {
  type DocumentReference,
  FieldValue,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore';
import {
  EMPTY,
  type Observable,
  catchError,
  count,
  defer,
  filter,
  from,
  map,
  mergeMap,
} from 'rxjs';
import { CONCURRENCY, DELETED_ROOMS } from './cleanup.constants.js';
import { millisOf } from './room-eraser.js';

/** Reports something that failed without stopping the rest. */
export type ReportFailure = (context: string, error: unknown) => void;

/**
 * Deletes the rooms nobody has used since `cutoff`: no round started, and nobody present in the
 * room. Deleting the room's document is enough: `eraseDeletedRoom` then erases what is under it,
 * exactly as when a moderator deletes a room.
 *
 * @param db The database.
 * @param cutoff Rooms last used before this are deleted.
 * @param report Told about a room that couldn't be deleted; the next day tries again.
 * @returns How many rooms were deleted.
 */
export function deleteInactiveRooms(
  db: Firestore,
  cutoff: Date,
  report: ReportFailure,
): Observable<number> {
  const quiet = db.collection('rooms').where('roundStartedAt', '<', cutoff).select();
  // A stream, not one read: the rooms never all sit in memory.
  return from(quiet.stream() as unknown as AsyncIterable<QueryDocumentSnapshot>).pipe(
    // mergeMap: rooms are independent, so a few are handled at a time.
    mergeMap(
      (room) =>
        deleteIfEmpty(db, room, cutoff).pipe(
          catchError((error: unknown) => {
            report('Deleting an inactive room', error);
            return EMPTY;
          }),
        ),
      CONCURRENCY,
    ),
    count(),
  );
}

function deleteIfEmpty(
  db: Firestore,
  room: QueryDocumentSnapshot,
  cutoff: Date,
): Observable<unknown> {
  return lastSeen(room.ref).pipe(
    filter((seenAt) => seenAt < cutoff.getTime()),
    mergeMap(() =>
      db
        .batch()
        // The same marker as a moderator's delete: nobody recreates the room before it is erased.
        .set(db.collection(DELETED_ROOMS).doc(room.id), { deletedAt: FieldValue.serverTimestamp() })
        // The precondition keeps a room that someone started using again since it was read.
        .delete(room.ref, { lastUpdateTime: room.updateTime })
        .commit(),
    ),
  );
}

/** @returns When anyone was last in the room, in ms since the epoch; 0 when it has no people. */
function lastSeen(room: DocumentReference): Observable<number> {
  const latest = room.collection('participants').orderBy('lastSeenAt', 'desc').limit(1);
  return defer(() => latest.get()).pipe(
    map((people) => millisOf(people.docs.at(0)?.get('lastSeenAt'))),
  );
}
