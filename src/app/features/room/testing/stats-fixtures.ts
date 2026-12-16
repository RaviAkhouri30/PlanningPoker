import { DeckType } from '@shared/enums/deck-type.enum';
import { Deck } from '@shared/models/deck.model';
import { VotingStats } from '@shared/models/voting-stats.model';

/** Voting stats on the modified Fibonacci deck, the voters named after the cards' order. */
export function statsOf(cards: readonly string[], deck = DeckType.ModifiedFibonacci): VotingStats {
  const names = ['Leo', 'Mira', 'Sam', 'Ana', 'Jonah', 'Priya', 'Kai', 'Noor'];
  return new VotingStats(
    new Deck(deck),
    cards.map((card, index) => ({ voterName: names[index] ?? 'X', isMine: false, card })),
  );
}
