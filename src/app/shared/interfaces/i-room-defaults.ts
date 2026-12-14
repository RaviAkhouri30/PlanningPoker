import { type DeckType } from '@shared/enums/deck-type.enum';

/** The settings a new room starts with: the moderator's last choices in this browser. */
export interface IRoomDefaults {
  readonly deck: DeckType;
  readonly autoReveal: boolean;
  /** Start the next story automatically once one is settled. */
  readonly autoStartNext: boolean;
  readonly spectatorsByDefault: boolean;
  /** The countdown, in seconds. */
  readonly timerSeconds: number;
  /** Close voting when the countdown reaches zero. */
  readonly lockOnTimeUp: boolean;
}
