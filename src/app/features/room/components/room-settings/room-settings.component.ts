import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SheetComponent } from '@shared/components/sheet/sheet.component';
import { DECK_SAMPLE_SIZE, deckDefinition } from '@shared/constants/decks.constants';
import { MS_PER_SECOND, TIMER_LIMITS } from '@shared/constants/timer.constants';
import { DeckType } from '@shared/enums/deck-type.enum';
import { IconName } from '@shared/enums/icon-name.enum';
import { type Room } from '@shared/models/room.model';
import { formatClock } from '@shared/utils/display.util';

/** One deck the moderator can pick. */
interface IDeckOption {
  readonly type: DeckType;
  readonly label: string;
  /** The first few cards, e.g. "0 ½ 1 2 3 5 8". */
  readonly sample: string;
}

const DECK_OPTIONS: readonly IDeckOption[] = Object.values(DeckType).map((type) => ({
  type,
  label: deckDefinition(type).label,
  sample: deckDefinition(type).cards.slice(0, DECK_SAMPLE_SIZE).join(' '),
}));

const STEP = TIMER_LIMITS.stepSeconds;

/**
 * Room settings, the moderator's side sheet: the card deck, voting (I vote too, flip when everyone
 * has voted, start the next story by itself) and the timer (time per round, lock at time up).
 * Each change is saved at once; the choices carry over to the moderator's next room.
 */
@Component({
  selector: 'app-room-settings',
  imports: [IconComponent, SheetComponent],
  templateUrl: './room-settings.component.html',
  styleUrl: './room-settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomSettingsComponent {
  /** Whether the sheet shows. */
  public readonly open = input(false);
  /** The room, for its current settings. */
  public readonly room = input.required<Room>();
  /** Whether the moderator votes too; off means they only facilitate. */
  public readonly voting = input(false);

  /** The sheet was closed. */
  public readonly closed = output();
  /** A deck was picked. */
  public readonly deckPick = output<DeckType>();
  /** Asked to turn auto-reveal on or off. */
  public readonly autoRevealToggle = output();
  /** Asked to turn starting the next story automatically on or off. */
  public readonly autoStartToggle = output();
  /** Asked to let players change their card after the flip, or not. */
  public readonly changeAfterFlipToggle = output();
  /** Vote too, or only facilitate. */
  public readonly votingToggle = output();
  /** Asked for a countdown of this many seconds. */
  public readonly timerChange = output<number>();
  /** Asked to turn the lock at zero on or off. */
  public readonly lockToggle = output();

  protected readonly duration = computed(() =>
    formatClock(this.room().timerSeconds * MS_PER_SECOND),
  );
  protected readonly shorter = computed(() => this.room().timerSeconds - STEP);
  protected readonly longer = computed(() => this.room().timerSeconds + STEP);
  protected readonly limits = TIMER_LIMITS;
  protected readonly shorterLabel = `${String(STEP)} seconds shorter`;
  protected readonly longerLabel = `${String(STEP)} seconds longer`;
  protected readonly decks = DECK_OPTIONS;
  protected readonly icons = IconName;
}
