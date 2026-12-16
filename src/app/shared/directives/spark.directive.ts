import { Directive, computed, input } from '@angular/core';

/** One spark of a burst: where it flies to from the middle, its size and when it sets off. */
export interface ISpark {
  /** Horizontal flight, in pixels from the middle. */
  readonly x: number;
  /** Vertical flight, in pixels from the middle (down is positive). */
  readonly y: number;
  /** Width and height, in pixels. */
  readonly size: number;
  /** Wait before it flies, in milliseconds. */
  readonly delay: number;
  /** Which of the burst's colours it takes, from 0. */
  readonly hue: number;
  /** A four-pointed star, or else a round glint. */
  readonly star: boolean;
}

/**
 * Sets one spark's flight on its element as CSS variables (`--spark-x`, `--spark-y`,
 * `--spark-size`, `--delay`), which the burst's keyframes read. Templates may not bind styles
 * directly (CLAUDE.md §6), so dynamic values go through a directive's host binding.
 */
@Directive({
  selector: '[appSpark]',
  host: {
    '[style.--spark-x]': 'x()',
    '[style.--spark-y]': 'y()',
    '[style.--spark-size]': 'size()',
    '[style.--delay]': 'delay()',
  },
})
export class SparkDirective {
  /** The spark. */
  public readonly appSpark = input.required<ISpark>();

  protected readonly x = computed(() => `${String(this.appSpark().x)}px`);
  protected readonly y = computed(() => `${String(this.appSpark().y)}px`);
  protected readonly size = computed(() => `${String(this.appSpark().size)}px`);
  protected readonly delay = computed(() => `${String(this.appSpark().delay)}ms`);
}
