import { type Firestore, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { type Observable, count, from, mergeMap } from 'rxjs';
import { CONCURRENCY } from './cleanup.constants.js';

/**
 * Deletes the room-limit documents (`guests/{uid}`) whose last room is older than `before`. They
 * only matter for a day, so nothing about a guest's rooms is kept for long (ADR-0015).
 * @returns How many were deleted.
 */
export function deleteOldQuotas(db: Firestore, before: Date): Observable<number> {
  const old = db.collection('guests').where('lastRoomAt', '<', before).select();
  return from(old.stream() as unknown as AsyncIterable<QueryDocumentSnapshot>).pipe(
    // mergeMap: documents are independent, so a few are deleted at a time.
    mergeMap((quota) => quota.ref.delete(), CONCURRENCY),
    count(),
  );
}
