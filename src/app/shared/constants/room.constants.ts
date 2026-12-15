/** Letters and digits for codes and ids: no 0/O, 1/I/L, so a code read aloud is unambiguous. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * A code is four characters, a dash, then four more: `X7K2-92QP`, 31^8 (about 850 billion). It is
 * the only key to a room, and guesses cost nothing but billed reads, so it must be long enough
 * that the reads the daily pause allows find no room (ADR-0016).
 */
export const CODE_HEAD_LENGTH = 4;
export const CODE_TAIL_LENGTH = 4;

/** Random characters after a room's slug: 31^12, about 59 bits, so a room link can't be guessed. */
export const ROOM_ID_SUFFIX_LENGTH = 12;

/** Characters of the room name kept in its id. */
export const ROOM_SLUG_MAX_LENGTH = 32;

/** The id slug when a room has no usable name. */
export const FALLBACK_ROOM_SLUG = 'room';

/**
 * The least time between two of this person's vote writes. The rules allow one change to a seat
 * a second (ADR-0017); the extra 100 ms covers the server stamping the last one a little late.
 */
export const VOTE_GAP_MS = 1100;

/** The name of a room created without one. */
export const DEFAULT_ROOM_NAME = 'Planning poker';

/** Cards flip this long after the last player votes, so the last card is seen landing. */
export const AUTO_REVEAL_DELAY_MS = 700;

/**
 * How often an open room tells the others you're still there, while its tab is on screen. Every
 * heartbeat is read by everyone in the room, so it is most of a room's Firestore reads: a minute
 * keeps "online" honest at half the cost of 30 s (docs/performance).
 */
export const HEARTBEAT_INTERVAL_MS = 60_000;

/** Someone counts as online when seen within this window (two missed heartbeats and a margin). */
export const ONLINE_WINDOW_MS = 150_000;

/**
 * Retries for reading a revealed round's cards. The moderator's own tab sees its flip before the
 * server has stored it, so its first read can be refused (ADR-0008); the server catches up fast.
 */
export const ROUND_VOTES_RETRIES = 5;

/** Wait between those retries. */
export const ROUND_VOTES_RETRY_MS = 400;

/** How often the round timer redraws. */
export const TIMER_TICK_MS = 1000;

/** Attempts at creating a room before giving up, in case a random code is already taken. */
export const ROOM_CREATE_ATTEMPTS = 3;

/**
 * A new seat is announced only when it was taken within this window, so a listener that fills in
 * late (cache first, then the server) never announces people who were already there.
 */
export const JOIN_NOTICE_WINDOW_MS = 60_000;
