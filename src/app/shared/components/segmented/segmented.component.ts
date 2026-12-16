import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { SegmentedLook } from '@shared/enums/segmented-look.enum';
import { type ISegment } from '@shared/interfaces/i-segment';

/** The keys that move between segments, and by how much, or to which end. */
const MOVES = new Map<string, number | 'first' | 'last'>([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1],
  ['Home', 'first'],
  ['End', 'last'],
]);

/**
 * A row of tabs that switches what a panel shows (WAI-ARIA tabs with automatic activation): one
 * tab stop, the arrow keys, Home and End move and pick, the chosen tab points at its panel.
 */
@Component({
  selector: 'app-segmented',
  templateUrl: './segmented.component.html',
  styleUrl: './segmented.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-look]': 'look()' },
})
export class SegmentedComponent {
  /** The tabs. */
  public readonly segments = input.required<readonly ISegment[]>();
  /** The chosen tab's id. */
  public readonly selected = input.required<string>();
  /** The tab list's accessible name. */
  public readonly label = input.required<string>();
  /** The id of the panel the chosen tab controls, if any. */
  public readonly controls = input('');
  /** How it is drawn. */
  public readonly look = input(SegmentedLook.Track);

  /** A tab was chosen: its id. */
  public readonly segmentPick = output<string>();

  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');

  /** Moves to and picks another tab with the keyboard. */
  protected onKey(event: KeyboardEvent): void {
    const move = MOVES.get(event.key);
    if (move === undefined) {
      return;
    }
    event.preventDefault();
    const count = this.segments().length;
    const current = this.segments().findIndex((segment) => segment.id === this.selected());
    let index = current + (typeof move === 'number' ? move : 0);
    if (move === 'first') {
      index = 0;
    } else if (move === 'last') {
      index = count - 1;
    }
    this.choose((index + count) % count);
  }

  /** Picks the tab at `index`. */
  protected choose(index: number): void {
    const segment = this.segments().at(index);
    if (segment === undefined) {
      return;
    }
    this.segmentPick.emit(segment.id);
    this.tabs().at(index)?.nativeElement.focus();
  }
}
