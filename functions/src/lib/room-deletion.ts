import { FieldValue, type Firestore, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { type Observable, defer } from 'rxjs';
import { DELETED_ROOMS } from './cleanup.constants.js';

/**
 * Deletes a room the way a moderator's delete does, so `eraseDeletedRoom` erases what is under
 * it: the room and its `deletedRooms` marker in one batch, which stops anyone creating the room
 * again before it is erased (ADR-0016).
 *
 * @param db The database.
 * @param room The room, as read.
 * @returns Completes once stored. Fails when the room changed since it was read: the precondition
 *   keeps a room that someone started using again.
 */
export function deleteRoomWithMarker(
  db: Firestore,
  room: QueryDocumentSnapshot,
): Observable<unknown> {
  return defer(() =>
    db
      .batch()
      .set(db.collection(DELETED_ROOMS).doc(room.id), { deletedAt: FieldValue.serverTimestamp() })
      .delete(room.ref, { lastUpdateTime: room.updateTime })
      .commit(),
  );
}
