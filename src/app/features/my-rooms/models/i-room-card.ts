import { type RoomRole } from '@shared/enums/room-role.enum';

/** One room on My rooms, ready to show. */
export interface IRoomCard {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  /** Your role there: colours its badge. */
  readonly role: RoomRole;
  /** The guest is its moderator, so forgetting it deletes it for everyone. */
  readonly isModerator: boolean;
  /** e.g. "Moderator". */
  readonly roleLabel: string;
  /** e.g. "Opened yesterday". */
  readonly visitLabel: string;
  /** A room from before 1.14.2, retired for security (ADR-0017): it can only be forgotten. */
  readonly retired: boolean;
  /** Router commands that open the room. */
  readonly open: readonly string[];
}
