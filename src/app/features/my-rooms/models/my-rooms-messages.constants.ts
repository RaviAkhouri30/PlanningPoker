import { RoomRole } from '@shared/enums/room-role.enum';
import { RoomRemoval } from './room-removal.enum';

/** How long the server may take to confirm a removal before it counts as failed. */
export const REMOVAL_TIMEOUT_MS = 15_000;

/** The words on My rooms. */
export const MY_ROOMS_MESSAGES = {
  title: 'My rooms',
  welcomePrefix: 'Welcome back, ',
  untitled: 'Untitled room',
  openedPrefix: 'Opened ',
  retired: 'Closed: older rooms were retired for security',
  forgetFailed: 'Could not delete that. Check your connection and try again.',
  oneRoom: 'room',
  manyRooms: 'rooms',
} as const;

/** What the toast says after each outcome; `NotSignedIn` gets a lasting note on the page instead. */
export const REMOVAL_MESSAGES: ReadonlyMap<RoomRemoval, string> = new Map([
  [RoomRemoval.Deleted, 'Room permanently deleted.'],
  [RoomRemoval.Left, 'You left the room. Your seat and votes are deleted.'],
  [RoomRemoval.Gone, 'Removed. There was nothing left to delete.'],
]);

/** How each role reads on a room card. */
export const ROLE_LABELS: ReadonlyMap<RoomRole, string> = new Map([
  [RoomRole.Moderator, 'Moderator'],
  [RoomRole.Player, 'Player'],
  [RoomRole.Spectator, 'Spectator'],
]);
