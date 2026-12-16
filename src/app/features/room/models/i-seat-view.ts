import { type Animal } from '@shared/enums/animal.enum';
import { type ScoreBand } from '@shared/enums/score-band.enum';
import { type CardTone } from './card-tone.enum';

/** What a seat's card slot shows. */
export enum SeatSlot {
  /** Still choosing: animated dots. */
  Thinking = 'thinking',
  /** Voted: a card, face down until the flip. */
  Card = 'card',
  /** No vote and none coming (revealed, or no story): a dash. */
  Empty = 'empty',
}

/** One person as the table and the players panel show them. */
export interface ISeatView {
  readonly uid: string;
  /** "You", or the first name. */
  readonly shortName: string;
  /** The name on the table: the first name, "(you)" added for this person. */
  readonly seatName: string;
  /** The full name, "(you)" added for this person. */
  readonly fullName: string;
  readonly colour: number;
  /** The animal on the avatar; `null` shows initials. */
  readonly avatar: Animal | null;
  readonly isMe: boolean;
  readonly isPlayer: boolean;
  /** e.g. "Moderator · player". */
  readonly roleLabel: string;
  readonly online: boolean;
  readonly slot: SeatSlot;
  /** The card, once revealed. */
  readonly card: string | null;
  /** The card's third of the deck once revealed; `None` before the flip or with no vote. */
  readonly band: ScoreBand;
  /** How the card is marked after the flip: median, lowest or highest. */
  readonly tone: CardTone;
  /** The moderator running the round without voting: the host marker, not a card. */
  readonly isHost: boolean;
  /** Your own card before the flip, shown to you alone on your seat's card. */
  readonly ownCard: string | null;
  /** e.g. "Voted 5", "Thinking…". */
  readonly status: string;
  /** Stagger for the flip, in ms. */
  readonly flipDelay: number;
}
