import { StoreErrorKind } from '@core/enums/store-error-kind.enum';
import { StoreError } from '@core/interfaces/i-realtime-store';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { RoomLimit, RoomLimitError } from '@shared/utils/room-quota.util';
import { createFailure } from './create-failure.util';
import { LANDING_MESSAGES } from './landing-messages.constants';

describe('createFailure', () => {
  it.each([
    [new RoomLimitError(RoomLimit.TooSoon), USAGE_MESSAGES.roomTooSoon],
    [new RoomLimitError(RoomLimit.PerDay), USAGE_MESSAGES.roomsToday],
    [new StoreError(StoreErrorKind.Denied), LANDING_MESSAGES.createRefused],
    [new Error('offline'), LANDING_MESSAGES.createFailed],
  ])('should explain %o', (error, message) => {
    expect(createFailure(error)).toBe(message);
  });
});
