import { Directive, ElementRef, inject, output } from '@angular/core';

/**
 * Closes a modal `<dialog>` when its backdrop is clicked. A click on the backdrop lands on the
 * dialog element itself, while the dialog's content covers the rest of it, so "the dialog was the
 * target" means "outside the content". The press must start there too: a drag that begins in a
 * field and ends outside (selecting text, say) is not a click outside.
 */
@Directive({
  selector: 'dialog[appLightDismiss]',
  host: { '(pointerdown)': 'onPointerDown($event)', '(click)': 'onClick($event)' },
})
export class LightDismissDirective {
  /** The backdrop was clicked. */
  public readonly appLightDismiss = output();

  private readonly element: HTMLDialogElement =
    inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private pressedOutside = false;

  protected onPointerDown(event: Event): void {
    this.pressedOutside = event.target === this.element;
  }

  protected onClick(event: Event): void {
    if (this.pressedOutside && event.target === this.element) {
      this.appLightDismiss.emit();
    }
    this.pressedOutside = false;
  }
}
