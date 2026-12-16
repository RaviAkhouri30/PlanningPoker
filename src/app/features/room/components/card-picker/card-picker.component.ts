import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SparklesComponent } from '@shared/components/sparkles/sparkles.component';
import { BREAK_CARD } from '@shared/constants/cards.constants';
import { IconName } from '@shared/enums/icon-name.enum';

/** The keys that move between cards, and by how much. */
const MOVES = new Map<string, number>([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1],
]);

/** Cards per row at most, on a desktop mat: a 13-card deck lies in rows of 7 and 6. */
const MAX_PER_ROW = 7;
/** Cards per row at least, so a short deck still makes two even rows. */
const MIN_PER_ROW = 4;
/** The deck lies in two rows on the mat. */
const ROWS = 2;
/** Sparks thrown off by a picked card, and how far they fly (just past its edges), in px. */
const SPARK_COUNT = 12;
const SPARK_SPREAD = 62;

/**
 * Your cards, on the table's mat: the whole deck in two rows (five to a row on a phone), each
 * with its value in the corners. One Tab stop (a toolbar): the arrow keys, Home and End move,
 * Enter or Space plays. The played card rises and fills with the accent; playing it again takes
 * it back.
 */
@Component({
  selector: 'app-card-picker',
  imports: [IconComponent, SparklesComponent],
  templateUrl: './card-picker.component.html',
  styleUrl: './card-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardPickerComponent {
  /** The deck's cards, in order. */
  public readonly cards = input.required<readonly string[]>();
  /** The card played this round, or `null`. */
  public readonly picked = input<string | null>(null);
  /** Whether cards can be played now. */
  public readonly enabled = input(false);
  /** The panel's heading: "Pick your card", "Changed your mind?". */
  public readonly title = input('');
  /** What the heading means: "You can change it until the cards flip." */
  public readonly hint = input('');

  /** A card was played (or played again, to take it back). */
  public readonly pick = output<string>();

  /** The card that holds the Tab stop. */
  protected readonly focusIndex = signal(0);
  protected readonly tabStop = computed(() => {
    const picked = this.cards().indexOf(this.picked() ?? '');
    return picked >= 0 ? picked : Math.min(this.focusIndex(), this.cards().length - 1);
  });
  /** How many cards a row holds: half the deck, rounded up, within limits. */
  protected readonly perRow = computed(() =>
    Math.min(MAX_PER_ROW, Math.max(MIN_PER_ROW, Math.ceil(this.cards().length / ROWS))),
  );
  protected readonly breakCard = BREAK_CARD;
  /** The break card shows only an icon, so it is named here. */
  protected readonly breakLabel = 'I need a break';
  protected readonly coffeeIcon = IconName.Coffee;
  protected readonly checkIcon = IconName.Check;
  protected readonly sparkCount = SPARK_COUNT;
  protected readonly sparkSpread = SPARK_SPREAD;

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('card');

  /** Moves the focus along the row. */
  protected onKey(event: KeyboardEvent, index: number): void {
    const count = this.cards().length;
    let next: number | null = null;
    const step = MOVES.get(event.key);
    if (step !== undefined) {
      next = (index + step + count) % count;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = count - 1;
    }
    if (next === null) {
      return;
    }
    event.preventDefault();
    this.focusIndex.set(next);
    this.buttons().at(next)?.nativeElement.focus();
  }
}
