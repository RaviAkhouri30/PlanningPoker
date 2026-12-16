import { statsOf } from '../testing/stats-fixtures';
import { CardTone } from './card-tone.enum';
import { toneOf, votePiles, votesLabel } from './vote-piles';

describe('votePiles', () => {
  it('should pile the votes by card in deck order, tagging the median, lowest and highest', () => {
    const piles = votePiles(statsOf(['8', '5', '3', '5', '?']));

    expect(piles.map((pile) => [pile.label, pile.tag, pile.countLabel])).toEqual([
      ['3', 'Low', '1 vote'],
      ['5', 'Median', '2 votes'],
      ['8', 'High', '1 vote'],
      ['?', '', '1 vote'],
    ]);
  });

  it('should tag a single pile "Everyone" when all agree', () => {
    expect(votePiles(statsOf(['5', '5'])).map((pile) => pile.tag)).toEqual(['Everyone']);
  });
});

describe('toneOf', () => {
  const stats = statsOf(['3', '5', '5', '8']);

  it.each([
    ['5', CardTone.Median],
    ['3', CardTone.Low],
    ['8', CardTone.High],
    ['?', CardTone.Plain],
  ])('should mark %s as %s', (card, tone) => {
    expect(toneOf(stats, card)).toBe(tone);
  });

  it('should leave a card plain when there are no stats or no card', () => {
    expect(toneOf(null, '5')).toBe(CardTone.Plain);
    expect(toneOf(stats, null)).toBe(CardTone.Plain);
  });
});

describe('votesLabel', () => {
  it('should count one vote in the singular and more in the plural', () => {
    expect([votesLabel(1), votesLabel(3)]).toEqual(['1 vote', '3 votes']);
  });
});
