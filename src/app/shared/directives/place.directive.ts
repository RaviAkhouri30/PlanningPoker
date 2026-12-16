import { Directive, input } from '@angular/core';

/**
 * Where a fixed-position element sits in the viewport, in pixels: one vertical and one horizontal
 * edge are set, the others are `null` (left to the element's size).
 */
export interface IPlacement {
  readonly top: number | null;
  readonly bottom: number | null;
  readonly left: number | null;
  readonly right: number | null;
}

/**
 * Pins a `position: fixed` element by its edges (a menu next to its button), so templates bind
 * no styles directly.
 */
@Directive({
  selector: '[appPlace]',
  host: {
    '[style.top.px]': 'appPlace().top',
    '[style.bottom.px]': 'appPlace().bottom',
    '[style.left.px]': 'appPlace().left',
    '[style.right.px]': 'appPlace().right',
  },
})
export class PlaceDirective {
  /** The element's edges in the viewport. */
  public readonly appPlace = input.required<IPlacement>();
}
