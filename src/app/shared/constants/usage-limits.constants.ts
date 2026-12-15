/**
 * Limits that keep one guest or one room from running up the bill now that the project pays for
 * use beyond Firestore's free quota (ADR-0015). `firestore.rules` enforces them; keep the two in step.
 */
export const USAGE_LIMITS = {
  /** The shortest wait between two rooms created by one guest. */
  roomCooldownMs: 30_000,
  /** Rooms one guest may create in `roomWindowMs`. */
  roomsPerWindow: 20,
  /** The window `roomsPerWindow` counts in: a day from the first room in it. */
  roomWindowMs: 86_400_000,
  /** People one room can seat. */
  peoplePerRoom: 50,
  /** Stories one room can hold. */
  storiesPerRoom: 200,
} as const;

/** The counters a room keeps (`rooms/{roomId}/counters/{name}`), which the rules check. */
export enum RoomCounter {
  People = 'people',
  Stories = 'stories',
}
