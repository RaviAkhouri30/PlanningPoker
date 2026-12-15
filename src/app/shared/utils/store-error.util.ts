import { StoreErrorKind } from '@core/enums/store-error-kind.enum';
import { StoreError } from '@core/interfaces/i-realtime-store';

/**
 * @returns Whether the store's rules refused: a limit, the daily pause, or not allowed.
 */
export function isRefused(error: unknown): boolean {
  return error instanceof StoreError && error.kind === StoreErrorKind.Denied;
}
