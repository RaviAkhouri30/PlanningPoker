import { ScoreBand } from '@shared/enums/score-band.enum';
import { type VotingStats } from '@shared/models/voting-stats.model';

/** A value the moderator can put in the settle field with one tap. */
export interface IQuickPick {
  readonly value: string;
  /** "median", "next up", or empty. */
  readonly note: string;
}

/** @returns The median, every other voted number, and the deck's next card above them. */
export function quickPicks(stats: VotingStats): readonly IQuickPick[] {
  const median = stats.medianCard;
  if (median === null) {
    return [];
  }
  const picks: IQuickPick[] = [{ value: median, note: 'median' }];
  for (const bar of stats.distribution) {
    if (bar.band !== ScoreBand.None && bar.card !== median) {
      picks.push({ value: bar.card, note: '' });
    }
  }
  const next = stats.nextUp;
  if (next !== null) {
    picks.push({ value: next, note: 'next up' });
  }
  return picks;
}
