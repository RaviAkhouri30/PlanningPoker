import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SparklesComponent } from '@shared/components/sparkles/sparkles.component';

/** The shower of sparks as the estimate lands, how far it flies and when (with the stamp), in ms. */
const SPARK_COUNT = 24;
const SPARK_SPREAD = 140;
const SPARK_DELAY_MS = 260;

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

  protected readonly sparkCount = SPARK_COUNT;
  protected readonly sparkSpread = SPARK_SPREAD;
  protected readonly sparkDelay = SPARK_DELAY_MS;
}
