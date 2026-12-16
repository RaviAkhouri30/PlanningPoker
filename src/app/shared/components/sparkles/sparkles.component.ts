import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RANDOM } from '@core/tokens/random.token';
import { type ISpark, SparkDirective } from '@shared/directives/spark.directive';

/** Sparks in a burst, unless told otherwise. */
const DEFAULT_COUNT = 12;
/** How far the sparks fly, in pixels, unless told otherwise. */
const DEFAULT_SPREAD = 56;
/** The burst's colours (its styles name them); each spark takes one at random. */
const HUES = 5;
/** Degrees in a full turn, and in half of one (to turn degrees into radians). */
const FULL_TURN = 360;
const HALF_TURN = 180;
/** How far a spark may stray from its even share of the circle, as a share of that share. */
const ANGLE_JITTER = 0.6;
/** A spark flies between 70 % and 120 % of the spread. */
const MIN_REACH = 0.7;
const REACH_RANGE = 0.5;
/** Spark sizes, in pixels: 5 to 12. */
const MIN_SIZE = 5;
const SIZE_RANGE = 7;
/** Sparks set off within this long of each other, in milliseconds, so the burst crackles. */
const DELAY_RANGE = 140;
/** The share of sparks drawn as stars; the rest are round glints. */
const STAR_SHARE = 0.6;

/**
 * A burst of sparks from the middle of its parent: stars and glints in random colours, flying out
 * in every direction and fading, a little differently each time. It plays once when it appears, so
 * show it with `@if` at the moment worth celebrating. Decorative only; with reduced motion it
 * shows nothing.
 */
@Component({
  selector: 'app-sparkles',
  imports: [SparkDirective],
  templateUrl: './sparkles.component.html',
  styleUrl: './sparkles.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class SparklesComponent {
  /** How many sparks. */
  public readonly count = input(DEFAULT_COUNT);
  /** How far they fly from the middle, in pixels. */
  public readonly spread = input(DEFAULT_SPREAD);
  /** A wait before the burst, in milliseconds (to land with another animation). */
  public readonly delay = input(0);

  protected readonly sparks = computed(() =>
    Array.from({ length: this.count() }, (_, index) => this.spark(index)),
  );

  private readonly random = inject(RANDOM);

  /** The spark at `index`: an even share of the circle, nudged at random, at a random reach. */
  private spark(index: number): ISpark {
    const turn = ((index + this.random() * ANGLE_JITTER) / this.count()) * FULL_TURN;
    const radians = (turn * Math.PI) / HALF_TURN;
    const reach = this.spread() * (MIN_REACH + this.random() * REACH_RANGE);
    return {
      x: Math.round(Math.cos(radians) * reach),
      y: Math.round(Math.sin(radians) * reach),
      size: MIN_SIZE + Math.round(this.random() * SIZE_RANGE),
      delay: this.delay() + Math.round(this.random() * DELAY_RANGE),
      hue: Math.floor(this.random() * HUES),
      star: this.random() < STAR_SHARE,
    };
  }
}
