import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, defer, map, merge, switchMap, tap, timer } from 'rxjs';
import { HOLD_MESSAGES, HOLD_TO_CONFIRM_MS } from '@shared/constants/hold.constants';

/** The keys that press a button. */
const PRESS_KEYS: ReadonlySet<string> = new Set(['Enter', ' ']);

/**
 * A button for an action that can't be undone: it fires only once it has been held down until
 * its fill reaches the end. Letting go early, sliding off or leaving it with the keyboard cancels.
 * Pointer and keyboard both hold it (Enter or Space). A click that no press led to comes from
 * assistive technology (a screen reader activating the button), which can't hold, so it confirms
 * at once: the dialog around it has already asked.
 */
@Component({
  selector: 'app-hold-button',
  templateUrl: './hold-button.component.html',
  styleUrl: './hold-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--hold]': 'duration' },
})
export class HoldButtonComponent {
  /** What the button does, e.g. `Hold to delete permanently`. */
  public readonly label = input.required<string>();

  /** The button was held to the end (or activated by assistive technology). */
  public readonly held = outputFromObservable(
    // defer: the subjects below are created after this field.
    defer(() =>
      merge(
        this.presses.pipe(
          // switchMap: letting go drops the hold that was counting down.
          switchMap((down) => (down ? timer(HOLD_TO_CONFIRM_MS) : EMPTY)),
          tap(() => {
            this.holding.set(false);
            this.tooShort.set(false);
          }),
          map(() => undefined),
        ),
        this.assisted,
      ),
    ),
  );

  protected readonly holding = signal(false);
  protected readonly duration = `${String(HOLD_TO_CONFIRM_MS)}ms`;

  protected readonly texts = computed(() => [
    this.label(),
    HOLD_MESSAGES.holding,
    HOLD_MESSAGES.tooShort,
  ]);

  protected readonly text = computed(() => {
    if (this.holding()) {
      return HOLD_MESSAGES.holding;
    }
    return this.tooShort() ? HOLD_MESSAGES.tooShort : this.label();
  });

  private readonly tooShort = signal(false);
  private readonly presses = new Subject<boolean>();
  private readonly assisted = new Subject<void>();
  // Set by a real press, so the click that follows it is not taken for assistive technology's.
  private pressed = false;

  protected onPointerDown(event: PointerEvent): void {
    if (event.button === 0) {
      this.press();
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (!PRESS_KEYS.has(event.key)) {
      return;
    }
    // The browser would click on Enter at once; the hold decides instead.
    event.preventDefault();
    if (!event.repeat) {
      this.press();
    }
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (PRESS_KEYS.has(event.key)) {
      event.preventDefault();
      this.release();
    }
  }

  protected onClick(): void {
    const pressed = this.pressed;
    this.pressed = false;
    if (!pressed) {
      this.assisted.next();
    }
  }

  /** Lets go: a hold still counting down is cancelled, and the button says to hold longer. */
  protected release(): void {
    if (!this.holding()) {
      return;
    }
    this.holding.set(false);
    this.tooShort.set(true);
    this.presses.next(false);
  }

  private press(): void {
    this.pressed = true;
    this.holding.set(true);
    this.presses.next(true);
  }
}
