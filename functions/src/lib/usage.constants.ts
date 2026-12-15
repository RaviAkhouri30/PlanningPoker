/**
 * The daily pause (ADR-0015). Firestore's day, and its free quota, run midnight to midnight in
 * Pacific time; the pause follows the same day.
 */
export const USAGE_TIME_ZONE = 'America/Los_Angeles';

/** How often usage is checked. Google's figures arrive up to four minutes late anyway. */
export const USAGE_SCHEDULE = 'every 5 minutes';

/**
 * Units a day before the pause: about ₹25 at Mumbai's prices once the free quota is used, so a
 * month of paused days stays under the owner's ₹1000 with room for reCAPTCHA and late figures.
 * Real use is far below it: an hour with ten people is about 15,000 units.
 */
export const DAILY_UNIT_LIMIT = 750_000;

/**
 * Units in a billing month (Pacific time, as Cloud Billing counts it) before the app stays paused
 * until the next month: about ₹450. Each daily pause can run past its limit by the minutes the
 * figures lag, so without this a month of attacked days could pass the ₹1000 budget. It leaves
 * room for that one last overshoot and reCAPTCHA's $8 tier.
 */
export const MONTHLY_UNIT_LIMIT = 15_000_000;

/**
 * Firestore's own counts and what each costs in units: a write is priced about three reads, plus
 * a read for its rules; a delete about a third of a read, counted as one; every API request one
 * more, which covers reads made by rules that the read count leaves out, refused ones too.
 */
export const USAGE_METRICS: readonly { readonly type: string; readonly units: number }[] = [
  { type: 'firestore.googleapis.com/document/read_ops_count', units: 1 },
  { type: 'firestore.googleapis.com/document/write_ops_count', units: 4 },
  { type: 'firestore.googleapis.com/document/delete_ops_count', units: 1 },
  { type: 'firestore.googleapis.com/api/request_count', units: 1 },
];

/** The function's own record of the pause; no client can read or write it. */
export const USAGE_STATE_PATH = 'system/usageWatch';

/** Monitoring's shortest sum, in seconds. */
export const MIN_ALIGNMENT_SECONDS = 60;
