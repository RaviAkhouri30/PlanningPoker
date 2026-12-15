import { DAY_MS } from './time.constants.js';

/**
 * Where the functions run: Mumbai. A Firestore trigger must run in its database's own region, so
 * this has to match the database's location (Firebase console → Firestore).
 */
export const REGION = 'asia-south1';

/** When the daily clean-up runs (cron): 03:00 in India, when the fewest rooms are in use. */
export const CLEANUP_SCHEDULE = '0 3 * * *';
export const CLEANUP_TIME_ZONE = 'Asia/Kolkata';

/** The longest one clean-up may take, in seconds; what is left waits for the next day. */
export const CLEANUP_TIMEOUT_SECONDS = 540;

/** Months without use before rooms and guest accounts are deleted; the privacy policy says so. */
export const INACTIVE_MONTHS = 12;

/**
 * The most copies of each function that run at once. Bounds the bill if something goes wrong;
 * a burst of deletions waits its turn instead.
 */
export const MAX_INSTANCES = 5;

/** Days a guest's room-limit document is kept after their last room: it only counts one day. */
export const QUOTA_KEEP_DAYS = 2;

/**
 * `deletedRooms/{roomId}`: written with a room's deletion and removed once it is erased, so that
 * nobody can create the room again while its people and votes still exist (ADR-0016).
 */
export const DELETED_ROOMS = 'deletedRooms';

/** The collection group of every vote, `rooms/{roomId}/rounds/{round}/votes/{uid}`. */
export const VOTES = 'votes';

/** Fields every vote carries so a leaver's votes are found by a query (ADR-0017). */
export const VOTE_ROOM_FIELD = 'roomId';
export const VOTE_UID_FIELD = 'uid';

/** How many rooms, rounds or pages are worked on at once. */
export const CONCURRENCY = 10;

/** Accounts read or deleted in one call: the most Firebase Auth allows. */
export const ACCOUNTS_PER_PAGE = 1000;

/**
 * @param now The current time.
 * @returns The moment before which something counts as inactive.
 */
/**
 * @param now The current time.
 * @returns The moment before which a guest's room-limit document can go.
 */
export function quotaExpiry(now: Date): Date {
  return new Date(now.getTime() - QUOTA_KEEP_DAYS * DAY_MS);
}

export function inactiveSince(now: Date): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - INACTIVE_MONTHS);
  return cutoff;
}
