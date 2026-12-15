import { StoreErrorKind } from '@core/enums/store-error-kind.enum';
import { StoreError } from '@core/interfaces/i-realtime-store';
import { toStoreError } from './store-error.mapper';

describe('toStoreError', () => {
  it('should say denied when the rules refused', () => {
    const cause = { code: 'permission-denied' };

    const error = toStoreError(cause);

    expect(error.kind).toBe(StoreErrorKind.Denied);
    expect(error.cause).toBe(cause);
  });

  it.each([{ code: 'unavailable' }, 'text', null])('should say unknown for %o', (cause) => {
    expect(toStoreError(cause).kind).toBe(StoreErrorKind.Unknown);
  });

  it('should keep a store error when it already is one', () => {
    const error = new StoreError(StoreErrorKind.Denied);

    expect(toStoreError(error)).toBe(error);
  });
});
