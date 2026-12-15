import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import { Increment, SERVER_TIME } from '@core/interfaces/i-realtime-store';
import { RoomCounter } from '@shared/constants/usage-limits.constants';
import { countIn, countOut } from './counter-writes';

describe('counter writes', () => {
  it('should add one, naming who came in, when counting in', () => {
    expect(countIn('r1', RoomCounter.People, 'u1')).toEqual({
      kind: StoreWriteKind.Merge,
      path: 'rooms/r1/counters/people',
      fields: { count: new Increment(1), last: 'u1', at: SERVER_TIME },
    });
  });

  it('should take one away when counting out', () => {
    expect(countOut('r1', RoomCounter.Stories, 's1')).toEqual({
      kind: StoreWriteKind.Merge,
      path: 'rooms/r1/counters/stories',
      fields: { count: new Increment(-1), last: 's1', at: SERVER_TIME },
    });
  });
});
