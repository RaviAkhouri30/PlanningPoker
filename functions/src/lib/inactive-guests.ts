import { type Auth, type UserRecord } from 'firebase-admin/auth';
import { EMPTY, type Observable, concatMap, defer, expand, map, reduce } from 'rxjs';
import { ACCOUNTS_PER_PAGE } from './cleanup.constants.js';

/**
 * Deletes the guest accounts (and the display name each one holds) not used since `cutoff`.
 * Accounts with a sign-in method are never touched: their owner can still come back to them.
 *
 * @param auth The accounts.
 * @param cutoff Guests last active before this are deleted.
 * @returns How many accounts were deleted.
 */
export function deleteInactiveGuests(auth: Auth, cutoff: Date): Observable<number> {
  return defer(() => auth.listUsers(ACCOUNTS_PER_PAGE)).pipe(
    // expand: each page names the next one, until there is none.
    expand((page) =>
      page.pageToken === undefined ? EMPTY : auth.listUsers(ACCOUNTS_PER_PAGE, page.pageToken),
    ),
    map((page) => page.users.filter((user) => isInactiveGuest(user, cutoff))),
    // concatMap: one bulk delete at a time, as Firebase Auth limits how often it may be called.
    concatMap((users) => deleteAll(auth, users)),
    reduce((total, deleted) => total + deleted, 0),
  );
}

function deleteAll(auth: Auth, users: readonly UserRecord[]): Observable<number> {
  return users.length === 0
    ? EMPTY
    : defer(() => auth.deleteUsers(users.map((user) => user.uid))).pipe(
        map((result) => result.successCount),
      );
}

/** A guest has no way to sign in: no provider, email or phone. */
function isInactiveGuest(user: UserRecord, cutoff: Date): boolean {
  const isGuest =
    user.providerData.length === 0 && user.email === undefined && user.phoneNumber === undefined;
  return isGuest && lastActive(user) < cutoff.getTime();
}

/** The session refreshes about hourly while the app is open, so that is the best sign of use. */
function lastActive({ metadata }: UserRecord): number {
  return Math.max(
    ...[metadata.lastRefreshTime, metadata.lastSignInTime, metadata.creationTime].map((time) =>
      typeof time === 'string' && time !== '' ? Date.parse(time) : 0,
    ),
  );
}
