import { statsOf } from '../testing/stats-fixtures';
import { VerdictTone, verdictOf } from './verdict';

describe('verdictOf', () => {
  it('should say everyone agrees when the numbers match', () => {
    expect(verdictOf(statsOf(['5', '5', '?']))).toEqual({
      tone: VerdictTone.Agreed,
      text: 'Everyone agrees on 5',
    });
  });

  it('should call one deck step apart close', () => {
    expect(verdictOf(statsOf(['5', '8'])).text).toBe('Close: 5 and 8 are one step apart');
  });

  it('should name whom to hear when the votes are spread', () => {
    expect(verdictOf(statsOf(['3', '5', '8', '8', 'break']))).toEqual({
      tone: VerdictTone.Talk,
      text: 'Spread over 3 cards: hear from Leo (3) and Sam, Ana (8) first',
    });
  });

  it('should ask for a talk when no vote is a number', () => {
    expect(verdictOf(statsOf(['?'])).tone).toBe(VerdictTone.Talk);
  });
});
