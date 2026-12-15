import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import { Increment, SERVER_TIME } from '@core/interfaces/i-realtime-store';
import { USAGE_LIMITS } from '@shared/constants/usage-limits.constants';
import {
  type IRoomQuota,
  RoomLimit,
  RoomLimitError,
  quotaWrite,
  readQuota,
  roomLimitAt,
  windowIsOver,
} from './room-quota.util';

describe('room quota', () => {
  const NOW = 10 * USAGE_LIMITS.roomWindowMs;

  function quota(changes: Partial<IRoomQuota> = {}): IRoomQuota {
    const hourAgo = NOW - 60 * 60 * 1000;
    return { rooms: 1, windowStartedAt: hourAgo, lastRoomAt: hourAgo, ...changes };
  }

  it('should read the stored quota, and null when there is none', () => {
    expect(readQuota({ rooms: 2, windowStartedAt: 1, lastRoomAt: 3, lastRoomId: 'r' })).toEqual({
      rooms: 2,
      windowStartedAt: 1,
      lastRoomAt: 3,
    });
    expect(readQuota(null)).toBeNull();
  });

  it('should allow a guest without a quota', () => {
    expect(roomLimitAt(null, NOW)).toBeNull();
  });

  it('should refuse a room within the cooldown', () => {
    expect(roomLimitAt(quota({ lastRoomAt: NOW - 1 }), NOW)).toBe(RoomLimit.TooSoon);
  });

  it('should refuse a room once the day’s rooms are used up', () => {
    expect(roomLimitAt(quota({ rooms: USAGE_LIMITS.roomsPerWindow }), NOW)).toBe(RoomLimit.PerDay);
  });

  it('should allow a room once the full day is over', () => {
    const dayAgo = NOW - USAGE_LIMITS.roomWindowMs;

    expect(
      roomLimitAt(quota({ rooms: USAGE_LIMITS.roomsPerWindow, windowStartedAt: dayAgo }), NOW),
    ).toBeNull();
  });

  it('should leave the decision to the rules when this device’s clock is behind', () => {
    const later = NOW + 1000;

    expect(
      roomLimitAt(
        quota({ rooms: USAGE_LIMITS.roomsPerWindow, windowStartedAt: later, lastRoomAt: later }),
        NOW,
      ),
    ).toBeNull();
  });

  it('should start a count for a first room or a new day', () => {
    const fields = {
      rooms: 1,
      windowStartedAt: SERVER_TIME,
      lastRoomAt: SERVER_TIME,
      lastRoomId: 'r',
    };

    expect(quotaWrite('u', null, 'r', false)).toEqual({
      kind: StoreWriteKind.Set,
      path: 'guests/u',
      fields,
    });
    expect(quotaWrite('u', quota(), 'r', true)).toMatchObject({ kind: StoreWriteKind.Set, fields });
  });

  it('should count on within the same day', () => {
    expect(quotaWrite('u', quota(), 'r', false)).toEqual({
      kind: StoreWriteKind.Update,
      path: 'guests/u',
      fields: { rooms: new Increment(1), lastRoomAt: SERVER_TIME, lastRoomId: 'r' },
    });
  });

  it('should tell when the window is a day old', () => {
    expect(windowIsOver(null, NOW)).toBe(false);
    expect(windowIsOver(quota(), NOW)).toBe(false);
    expect(windowIsOver(quota({ windowStartedAt: NOW - USAGE_LIMITS.roomWindowMs }), NOW)).toBe(
      true,
    );
  });

  it('should name the limit in the error', () => {
    const error = new RoomLimitError(RoomLimit.PerDay);

    expect(error.limit).toBe(RoomLimit.PerDay);
    expect(error.name).toBe('RoomLimitError');
  });
});
