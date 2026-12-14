/** What forgetting a room did. */
export enum RoomRemoval {
  /** The guest is its moderator: the room is deleted for everyone. */
  Deleted = 'deleted',
  /** The guest gave up their seat; the room stays for the others. */
  Left = 'left',
  /** There was nothing left to delete: the room, or the guest's seat in it, was already gone. */
  Gone = 'gone',
  /** This browser is no longer signed in as the guest who used the room, so nothing was deleted. */
  NotSignedIn = 'not-signed-in',
}
