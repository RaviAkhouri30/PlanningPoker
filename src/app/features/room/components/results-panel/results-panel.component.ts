import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NO_STAT } from '@shared/constants/voting.constants';
import { type VotingStats } from '@shared/models/voting-stats.model';
import { quickPicks } from '../../models/quick-picks';
import { verdictOf } from '../../models/verdict';
import { votePiles } from '../../models/vote-piles';
import { ConfettiBurstComponent } from '../confetti-burst/confetti-burst.component';
import { SettleEstimateComponent } from '../settle-estimate/settle-estimate.component';

/**
 * The middle of the table after the flip: the votes in piles by value (tagged Low, Median, High,
 * or Everyone) between the stats, the verdict in plain words, and the moderator's settle row.
 * Players see who is settling instead.
 */
@Component({
  selector: 'app-results-panel',
  imports: [ConfettiBurstComponent, SettleEstimateComponent],
  templateUrl: './results-panel.component.html',
  styleUrl: './results-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResultsPanelComponent {
  /** The revealed round's numbers. */
  public readonly stats = input.required<VotingStats>();
  /** Whether the settle row shows. */
  public readonly isModerator = input(false);
  /** The moderator's first name, for players: "Ravi is settling the estimate." */
  public readonly moderatorName = input('');
  /** Whether players can still change their card until it's settled. */
  public readonly changeAfterFlip = input(false);

  /** Accept a value as the estimate. */
  public readonly accept = output<string>();
  /** Vote on the same story again. */
  public readonly voteAgain = output();

  protected readonly piles = computed(() => votePiles(this.stats()));
  protected readonly verdict = computed(() => verdictOf(this.stats()));
  protected readonly picks = computed(() => quickPicks(this.stats()));
  protected readonly range = computed(() => {
    const stats = this.stats();
    if (stats.lowCard !== null && stats.highCard !== null) {
      return `${stats.lowCard}–${stats.highCard}`;
    }
    return stats.medianCard ?? NO_STAT;
  });
  protected readonly settling = computed(() => {
    const who = this.moderatorName() || 'The moderator';
    const tail = this.changeAfterFlip() ? ' Your card counts until then.' : '';
    return `${who} is settling the estimate.${tail}`;
  });
}
