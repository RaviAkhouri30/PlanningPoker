import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { IconComponent } from '@shared/components/icon/icon.component';
import { MENU_FLIP_SPACE_PX, MENU_GAP_PX } from '@shared/constants/menu.constants';
import { BackgroundDirective } from '@shared/directives/background.directive';
import { type IPlacement, PlaceDirective } from '@shared/directives/place.directive';
import { IconName } from '@shared/enums/icon-name.enum';
import { MenuAlign } from '@shared/enums/menu-align.enum';
import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';
import { layoutMenu, matchLetter } from './menu-rows';

let nextId = 0;

/**
 * A menu button and its popup (WAI-ARIA menu button pattern): ↓ or ↑ on the button opens it at
 * the first or last item, the arrow keys, Home, End and a first letter move through it, Enter
 * picks, Escape closes it and puts focus back on the button, and a click outside or Tab away
 * closes it. Near the bottom of the window it opens upwards.
 */
@Component({
  selector: 'app-menu',
  imports: [IconComponent, BackgroundDirective, PlaceDirective],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:pointerdown)': 'onPointerDown($event)',
    '(focusout)': 'onFocusOut($event)',
    // Fixed to the viewport, the popup follows its button when the page scrolls or resizes.
    '(window:scroll)': 'place()',
    '(window:resize)': 'place()',
  },
})
export class MenuComponent {
  /** What the menu lists. */
  public readonly entries = input.required<readonly MenuEntry[]>();
  /** The button's accessible name, e.g. "Story actions: Login page". */
  public readonly label = input.required<string>();
  /** The button's icon. */
  public readonly icon = input(IconName.More);
  /** A 32 px button, for rows; otherwise 40 px. */
  public readonly compact = input(false);
  /** Which edge of the button the popup lines up with. */
  public readonly align = input(MenuAlign.End);

  /** An item was picked: its `id`. */
  public readonly itemPick = output<string>();

  protected readonly menuId = `app-menu-${String(nextId++)}`;
  protected readonly open = signal(false);
  protected readonly upward = signal(false);
  /**
   * Where the popup sits. It is `position: fixed`, measured from the button, so a scrolling
   * ancestor (the stories rail) can't clip it.
   */
  protected readonly placement = signal<IPlacement>({
    top: null,
    bottom: null,
    left: null,
    right: null,
  });
  /** The item that holds the focus (roving tabindex). */
  protected readonly active = signal(0);
  protected readonly layout = computed(() => layoutMenu(this.entries()));
  protected readonly kinds = MenuEntryKind;
  protected readonly checkIcon = IconName.Check;

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly items = viewChildren<ElementRef<HTMLElement>>('item');
  private readonly keys = new Map<string, () => void>([
    [
      'ArrowDown',
      (): void => {
        this.moveBy(1);
      },
    ],
    [
      'ArrowUp',
      (): void => {
        this.moveBy(-1);
      },
    ],
    [
      'Home',
      (): void => {
        this.focusItem(0);
      },
    ],
    [
      'End',
      (): void => {
        this.focusItem(this.lastIndex());
      },
    ],
    [
      'Escape',
      (): void => {
        this.close(true);
      },
    ],
  ]);

  /** The button was clicked: opens at the first item, or closes. */
  protected toggle(): void {
    if (this.open()) {
      this.close(true);
    } else {
      this.openAt(0);
    }
  }

  /** ↓ and ↑ on the button open the menu at its first or last item. */
  protected onTriggerKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    event.preventDefault();
    this.openAt(event.key === 'ArrowDown' ? 0 : this.lastIndex());
  }

  /** Moves through the open menu, or closes it. */
  protected onMenuKey(event: KeyboardEvent): void {
    const handler = this.keys.get(event.key);
    if (handler !== undefined) {
      event.preventDefault();
      handler();
      return;
    }
    if (event.key.length === 1 && /\S/.test(event.key)) {
      const match = matchLetter(this.layout().labels, event.key, this.active());
      if (match !== null) {
        this.focusItem(match);
      }
    }
  }

  /** Picks an item and closes the menu, focus back on the button. */
  protected pick(id: string): void {
    this.itemPick.emit(id);
    this.close(true);
  }

  /** A press outside the menu closes it, leaving the focus where the press put it. */
  protected onPointerDown(event: Event): void {
    if (this.open() && !this.host.contains(event.target as Node | null)) {
      this.close(false);
    }
  }

  /** Tab out of the menu closes it. */
  protected onFocusOut(event: FocusEvent): void {
    if (this.open() && !this.host.contains(event.relatedTarget as Node | null)) {
      this.close(false);
    }
  }

  /** Measures the button and pins the popup under it, or over it near the bottom of the window. */
  protected place(): void {
    if (!this.open()) {
      return;
    }
    const box = this.trigger().nativeElement.getBoundingClientRect();
    const height = this.window?.innerHeight ?? 0;
    // clientWidth leaves out the page's scrollbar, which `right` is measured from.
    const width = this.document.documentElement.clientWidth;
    const upward = this.upward();
    const start = this.align() === MenuAlign.Start;
    this.placement.set({
      top: upward ? null : box.bottom + MENU_GAP_PX,
      bottom: upward ? height - box.top + MENU_GAP_PX : null,
      left: start ? box.left : null,
      right: start ? null : width - box.right,
    });
  }

  private openAt(index: number): void {
    const room =
      (this.window?.innerHeight ?? 0) - this.trigger().nativeElement.getBoundingClientRect().bottom;
    this.upward.set(room < MENU_FLIP_SPACE_PX);
    this.open.set(true);
    this.place();
    // The items exist only once the popup has rendered.
    afterNextRender(
      () => {
        this.focusItem(index);
      },
      { injector: this.injector },
    );
  }

  private close(returnFocus: boolean): void {
    this.open.set(false);
    if (returnFocus) {
      this.trigger().nativeElement.focus();
    }
  }

  private moveBy(step: number): void {
    const count = this.layout().labels.length;
    this.focusItem((this.active() + step + count) % count);
  }

  private focusItem(index: number): void {
    this.active.set(index);
    this.items().at(index)?.nativeElement.focus();
  }

  private lastIndex(): number {
    return Math.max(0, this.layout().labels.length - 1);
  }
}
