import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/enums/icon-name.enum';
import { type MatPage } from '../../models/mat-page.enum';

/** One page of the mat, as the pager draws it. */
interface IMatTab {
  readonly page: MatPage;
  readonly label: string;
  readonly current: boolean;
}

/** The id of the mat's panel, which the pager's tabs control. */
export const MAT_PANEL_ID = 'mat-panel';

/** The keys that move between the tabs, and which way. */
const STEP_KEYS: ReadonlyMap<string, number> = new Map([
  ['ArrowLeft', -1],
  ['ArrowRight', 1],
]);

/** The arrows' names at either end, where they have no page to show. */
const ARROW_NAMES = { previous: 'Previous page', next: 'Next page', show: 'Show ' } as const;

/**
 * Moves the mat between its pages (the round or the results, and your cards): an arrow either
 * side of the dots, and the dots themselves as tabs, the current one stretched into a pill that
 * names its page. The arrow keys move between the tabs, as the WAI-ARIA tabs pattern expects.
 */
@Component({
  selector: 'app-mat-pager',
  imports: [IconComponent],
  templateUrl: './mat-pager.component.html',
  styleUrl: './mat-pager.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatPagerComponent {
  /** The pages, in order. */
  public readonly pages = input.required<readonly MatPage[]>();
  /** The page on the mat. */
  public readonly page = input.required<MatPage>();
  /** Each page's name, e.g. "Your cards". */
  public readonly labels = input.required<ReadonlyMap<MatPage, string>>();

  /** A page was picked. */
  public readonly pagePick = output<MatPage>();

  protected readonly panelId = MAT_PANEL_ID;
  protected readonly icons = IconName;
  protected readonly tabs = computed((): readonly IMatTab[] =>
    this.pages().map((page) => ({
      page,
      label: this.labels().get(page) ?? '',
      current: page === this.page(),
    })),
  );
  protected readonly index = computed(() => this.pages().indexOf(this.page()));
  protected readonly previousName = computed(() =>
    this.nameOf(this.index() - 1, ARROW_NAMES.previous),
  );
  protected readonly nextName = computed(() => this.nameOf(this.index() + 1, ARROW_NAMES.next));
  protected readonly atStart = computed(() => this.index() <= 0);
  protected readonly atEnd = computed(() => this.index() >= this.pages().length - 1);

  private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tab');

  /** Picks the page `step` away from this one, if there is one. */
  protected move(step: number): void {
    const target = this.pages().at(this.index() + step);
    if (target !== undefined && this.index() + step >= 0) {
      this.pagePick.emit(target);
    }
  }

  protected onKey(event: KeyboardEvent): void {
    const step = STEP_KEYS.get(event.key);
    if (step !== undefined) {
      event.preventDefault();
      this.move(step);
      // The tabs pattern moves the focus with the selection.
      this.tabButtons()
        .at(Math.max(0, this.index() + step))
        ?.nativeElement.focus();
    }
  }

  /** "Show Your cards" for the page at `index`, or `fallback` past either end. */
  private nameOf(index: number, fallback: string): string {
    const tab = index >= 0 ? this.tabs().at(index) : undefined;
    return tab === undefined ? fallback : ARROW_NAMES.show + tab.label;
  }
}
