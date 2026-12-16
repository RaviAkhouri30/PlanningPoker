import { ScoreBand } from '@shared/enums/score-band.enum';
import { type VotingStats } from '@shared/models/voting-stats.model';

/** How the verdict reads at a glance. */
export enum VerdictTone {
  /** Everyone agrees: green. */
  Agreed = 'agreed',
  /** Worth a word before settling: amber. */
  Talk = 'talk',
}

/** The result in plain words, under the piles. */
export interface IVerdict {
  readonly tone: VerdictTone;
  readonly text: string;
}

/** @returns What the flip says: agreed, close, spread (and whom to hear), or nothing numeric. */
export function verdictOf(stats: VotingStats): IVerdict {
  const low = stats.lowCard;
  const high = stats.highCard;
  if (stats.numericCount === 0) {
    return { tone: VerdictTone.Talk, text: 'No numbers yet: talk it through, then vote again' };
  }
  if (low === null || high === null) {
    return { tone: VerdictTone.Agreed, text: `Everyone agrees on ${stats.medianCard ?? ''}` };
  }
  if (stats.spreadSteps === 1) {
    return { tone: VerdictTone.Talk, text: `Close: ${low} and ${high} are one step apart` };
  }
  const cards = stats.distribution.filter((bar) => bar.band !== ScoreBand.None).length;
  return {
    tone: VerdictTone.Talk,
    text:
      `Spread over ${String(cards)} cards: hear from ` +
      `${votersOf(stats, low)} (${low}) and ${votersOf(stats, high)} (${high}) first`,
  };
}

function votersOf(stats: VotingStats, card: string): string {
  return stats.distribution.find((bar) => bar.card === card)?.voters ?? '';
}
