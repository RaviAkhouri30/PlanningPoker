import { StoreErrorKind } from '@core/enums/store-error-kind.enum';
import { StoreError } from '@core/interfaces/i-realtime-store';

/** What Firestore answers when `firestore.rules` or App Check refuse a request. */
const DENIED_CODE = 'permission-denied';

/**
 * @param error Anything the Firestore SDK failed with.
 * @returns A `StoreError` with a provider-independent kind.
 */
export function toStoreError(error: unknown): StoreError {
  if (error instanceof StoreError) {
    return error;
  }
  const code: unknown =
    typeof error === 'object' && error !== null ? Reflect.get(error, 'code') : undefined;
  return new StoreError(
    code === DENIED_CODE ? StoreErrorKind.Denied : StoreErrorKind.Unknown,
    error,
  );
}
