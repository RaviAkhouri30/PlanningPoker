import { Directive, ElementRef, inject } from '@angular/core';

/** The controls a form can move the focus to: the first one Angular marks invalid. */
const INVALID_CONTROL = 'input.ng-invalid, textarea.ng-invalid, select.ng-invalid';

/**
 * On submit, moves the focus to the form's first invalid control and scrolls it to the middle of
 * the screen. The message under a field is easy to miss on a long form or a small screen; the
 * focus also tells a screen reader which field needs attention (WCAG 3.3.1).
 */
@Directive({
  selector: 'form[appFocusInvalid]',
  host: { '(submit)': 'focusFirstInvalid()' },
})
export class FocusInvalidDirective {
  private readonly form = inject<ElementRef<HTMLFormElement>>(ElementRef);

  /** Focuses the first invalid control, if there is one. */
  protected focusFirstInvalid(): void {
    const control = this.form.nativeElement.querySelector<HTMLElement>(INVALID_CONTROL);
    if (control === null) {
      return;
    }
    // preventScroll, then centre it: the default scroll can leave it under the sticky header.
    control.focus({ preventScroll: true });
    // jsdom has no scrollIntoView.
    if (typeof control.scrollIntoView === 'function') {
      control.scrollIntoView({ block: 'center' });
    }
  }
}
