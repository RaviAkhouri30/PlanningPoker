import { Increment, SERVER_TIME } from '@core/interfaces/i-realtime-store';
import { fromFirestoreFields, toFirestoreFields } from './firestore-fields';

describe('Firestore fields', () => {
  const sentinels = { serverTime: 'now', increment: (by: number) => `+${String(by)}` };

  it('should swap SERVER_TIME for the SDK sentinel when writing', () => {
    expect(toFirestoreFields({ at: SERVER_TIME, name: 'A' }, sentinels)).toEqual({
      at: 'now',
      name: 'A',
    });
  });

  it('should swap an Increment for the SDK increment when writing', () => {
    expect(toFirestoreFields({ count: new Increment(-1) }, sentinels)).toEqual({ count: '+-1' });
  });

  it('should turn timestamps into milliseconds when reading', () => {
    expect(fromFirestoreFields({ at: { toMillis: () => 5 }, name: 'A', none: null })).toEqual({
      at: 5,
      name: 'A',
      none: null,
    });
  });
});
