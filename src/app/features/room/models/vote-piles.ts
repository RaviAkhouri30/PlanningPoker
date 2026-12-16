import { type VotingStats } from '@shared/models/voting-stats.model';
import { CardTone } from './card-tone.enum';

/** One pile of same-value cards on the mat after the flip. */
export interface IVotePile {
  readonly card: string;
  /** The card as shown: "Break" for the break card. */
  readonly label: string;
  /** e.g. "3 votes". */
  readonly countLabel: string;
  /** "Median", "Low", "High", "Everyone", or empty. */
  readonly tag: string;
  readonly tone: CardTone;
}

const TAGS: ReadonlyMap<CardTone, string> = new Map([
  [CardTone.Median, 'Median'],
  [CardTone.Low, 'Low'],
  [CardTone.High, 'High'],
]);
const EVERYONE_TAG = 'Everyone';

/** @returns How a card is marked after the flip: the median first, then the lowest and highest. */
export function toneOf(stats: VotingStats | null, card: string | null): CardTone {
  if (stats === null || card === null) {
    return CardTone.Plain;
  }
  if (card === stats.medianCard) {
    return CardTone.Median;
  }
  if (card === stats.lowCard) {
    return CardTone.Low;
  }
  return card === stats.highCard ? CardTone.High : CardTone.Plain;
}

/** @returns "1 vote", "3 votes". */
export function votesLabel(count: number): string {
  return `${String(count)} ${count === 1 ? 'vote' : 'votes'}`;
}

/** @returns The revealed votes as piles in deck order, tagged when they matter. */
export function votePiles(stats: VotingStats): readonly IVotePile[] {
  const bars = stats.distribution;
  const unanimous = bars.length === 1;
  return bars.map((bar) => {
    const tone = toneOf(stats, bar.card);
    return {
      card: bar.card,
      label: bar.label,
      countLabel: votesLabel(bar.count),
      tag: unanimous ? EVERYONE_TAG : (TAGS.get(tone) ?? ''),
      tone,
    };
  });
}
