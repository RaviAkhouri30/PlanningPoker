import { StoreErrorKind } from '@core/enums/store-error-kind.enum';
import { StoreError } from '@core/interfaces/i-realtime-store';
import { isRefused } from './store-error.util';

describe('isRefused', () => {
  it('should be true only for a store error the rules refused', () => {
    expect(isRefused(new StoreError(StoreErrorKind.Denied))).toBe(true);
    expect(isRefused(new StoreError(StoreErrorKind.Unknown))).toBe(false);
    expect(isRefused(new Error('down'))).toBe(false);
  });
});
