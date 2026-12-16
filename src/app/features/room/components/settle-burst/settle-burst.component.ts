import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SparklesComponent } from '@shared/components/sparkles/sparkles.component';

/** The shower of sparks as the estimate lands, how far it flies and when (with the stamp), in ms. */
const SPARK_COUNT = 24;
const SPARK_SPREAD = 140;
const SPARK_DELAY_MS = 260;
/** Longer estimates than this get a smaller face, then a wider card too (up to 8 characters). */
const SHORT_ESTIMATE = 3;
const MEDIUM_ESTIMATE = 5;

/**
 * The moment an estimate is settled, over the mat for everyone: the estimate stamps down as a
 * pearl card in a shower of sparks, with the story's title, then fades. It lets clicks through, so
 * the room carries on underneath.
 */
@Component({
  selector: 'app-settle-burst',
  imports: [SparklesComponent],
  templateUrl: './settle-burst.component.html',
  styleUrl: './settle-burst.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status' },
})
export class SettleBurstComponent {
  /** The settled estimate. */
  public readonly estimate = input.required<string>();
  /** The story it settles. */
  public readonly title = input.required<string>();

  /** How long the estimate is, so a typed value like `12345678` fits on the card. */
  protected readonly size = computed(() => {
    const length = this.estimate().length;
    if (length <= SHORT_ESTIMATE) {
      return 'short';
    }
    return length <= MEDIUM_ESTIMATE ? 'medium' : 'long';
  });
  protected readonly sparkCount = SPARK_COUNT;
  protected readonly sparkSpread = SPARK_SPREAD;
  protected readonly sparkDelay = SPARK_DELAY_MS;
}
