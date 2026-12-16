import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { AvatarComponent } from '@shared/components/avatar/avatar.component';
import { CardTone } from '../../models/card-tone.enum';
import { type ISeatView, SeatSlot } from '../../models/i-seat-view';
import { SeatCardComponent } from '../seat-card/seat-card.component';

/** The host's line under their seat, and the role a screen reader hears. */
const HOSTING = 'Hosting';

/** What the line under a seat's name says, and how it's coloured. */
interface ISeatState {
  readonly text: string;
  readonly tone: string;
}

const NO_STATE: ISeatState = { text: '', tone: '' };

/**
 * One place at the table: an avatar in a ring, the name, a state line that is always there (so
 * every seat is the same height), and the card between the seat and the middle. The moderator who
 * doesn't vote has the host marker instead of a card. In the bottom row the card sits above.
 */
@Component({
  selector: 'app-table-seat',
  imports: [AvatarComponent, SeatCardComponent],
  templateUrl: './table-seat.component.html',
  styleUrl: './table-seat.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.seat--away]': '!seat().online',
    '[class.seat--bottom]': 'bottom()',
    '[class.seat--voted]': 'seat().slot === voted && !revealed()',
  },
})
export class TableSeatComponent {
  /** The person in this seat. */
  public readonly seat = input.required<ISeatView>();
  /** Whether the cards are face up. */
  public readonly revealed = input(false);
  /** In the bottom row: the card sits above the seat, towards the middle. */
  public readonly bottom = input(false);

  protected readonly voted = SeatSlot.Card;
  /**
   * What a screen reader hears for the seat, e.g. "Alex Kim (you), Hosting, Watching": the full
   * name (the visible one may be cut short) and the status. The visible lines are hidden from
   * them, so the host's role is said here.
   */
  protected readonly spoken = computed(() => {
    const seat = this.seat();
    return [seat.fullName, ...(seat.isHost ? [HOSTING] : []), seat.status].join(', ');
  });
  protected readonly state = computed((): ISeatState => {
    const seat = this.seat();
    if (seat.isHost) {
      return { text: HOSTING, tone: 'host' };
    }
    if (this.revealed()) {
      return outlierState(seat.tone);
    }
    if (seat.slot === SeatSlot.Card) {
      return { text: 'Voted', tone: 'voted' };
    }
    return seat.slot === SeatSlot.Thinking ? { text: 'Thinking', tone: '' } : NO_STATE;
  });
}

function outlierState(tone: CardTone): ISeatState {
  if (tone === CardTone.Low) {
    return { text: 'Lowest', tone: 'outlier' };
  }
  return tone === CardTone.High ? { text: 'Highest', tone: 'outlier' } : NO_STATE;
}
