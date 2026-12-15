/**
 * Firestore paths of the data model (docs/architecture/data-model.md). The single place that
 * spells them, for the services and the rules tests.
 */
export const STORE_PATHS = {
  room: (roomId: string): string => `rooms/${roomId}`,
  roomCode: (code: string): string => `roomCodes/${code}`,
  /** Marks a room as deleted until the functions have erased it (ADR-0016). */
  deletedRoom: (roomId: string): string => `deletedRooms/${roomId}`,
  /** A guest's room-creation limit (ADR-0015). */
  guest: (uid: string): string => `guests/${uid}`,
  /** One of a room's counters (ADR-0015). */
  counter: (roomId: string, name: string): string => `rooms/${roomId}/counters/${name}`,
  participants: (roomId: string): string => `rooms/${roomId}/participants`,
  participant: (roomId: string, uid: string): string => `rooms/${roomId}/participants/${uid}`,
  stories: (roomId: string): string => `rooms/${roomId}/stories`,
  story: (roomId: string, storyId: string): string => `rooms/${roomId}/stories/${storyId}`,
  rounds: (roomId: string): string => `rooms/${roomId}/rounds`,
  round: (roomId: string, round: number): string => `rooms/${roomId}/rounds/${String(round)}`,
  votes: (roomId: string, round: number): string => `rooms/${roomId}/rounds/${String(round)}/votes`,
  vote: (roomId: string, round: number, uid: string): string =>
    `rooms/${roomId}/rounds/${String(round)}/votes/${uid}`,
} as const;
