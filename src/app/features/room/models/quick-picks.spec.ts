import { statsOf } from '../testing/stats-fixtures';
import { quickPicks } from './quick-picks';

describe('quickPicks', () => {
  it('should offer the median, the other voted numbers and the next card up', () => {
    expect(quickPicks(statsOf(['3', '5', '5', '8', '?']))).toEqual([
      { value: '5', note: 'median' },
      { value: '3', note: '' },
      { value: '8', note: '' },
      { value: '13', note: 'next up' },
    ]);
  });

  it('should offer no next card above the top of the deck', () => {
    expect(quickPicks(statsOf(['100']))).toEqual([{ value: '100', note: 'median' }]);
  });

  it('should offer nothing when no vote is a number', () => {
    expect(quickPicks(statsOf(['?']))).toEqual([]);
  });
});
