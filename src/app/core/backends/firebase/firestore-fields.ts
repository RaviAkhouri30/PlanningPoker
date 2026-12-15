import { Increment, SERVER_TIME, type StoreFields } from '@core/interfaces/i-realtime-store';

/** The shape of an SDK `Timestamp`, without importing the SDK. */
interface ITimestampLike {
  toMillis(): number;
}

function isTimestamp(value: unknown): value is ITimestampLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Partial<ITimestampLike>).toMillis === 'function'
  );
}

/** The SDK's own stand-ins, passed in so this file never imports the SDK. */
export interface IFirestoreSentinels {
  readonly serverTime: unknown;
  readonly increment: (by: number) => unknown;
}

/**
 * @param fields Fields as the app writes them.
 * @param sentinels The SDK's server timestamp and increment.
 * @returns The fields with every `SERVER_TIME` and `Increment` swapped for the SDK's own.
 */
export function toFirestoreFields(
  fields: StoreFields,
  sentinels: IFirestoreSentinels,
): StoreFields {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, toFirestoreValue(value, sentinels)]),
  );
}

function toFirestoreValue(value: unknown, sentinels: IFirestoreSentinels): unknown {
  if (value === SERVER_TIME) {
    return sentinels.serverTime;
  }
  return value instanceof Increment ? sentinels.increment(value.by) : value;
}

/**
 * @param data A document's data as the SDK reads it.
 * @returns The fields with every timestamp as milliseconds, so no SDK type leaves the adapter.
 */
export function fromFirestoreFields(data: Readonly<Record<string, unknown>>): StoreFields {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      isTimestamp(value) ? value.toMillis() : value,
    ]),
  );
}
