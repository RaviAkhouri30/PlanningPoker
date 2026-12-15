import { type Observable } from 'rxjs';
import { type StoreErrorKind } from '@core/enums/store-error-kind.enum';
import { type StoreWriteKind } from '@core/enums/store-write-kind.enum';

/**
 * Stands for "the server's time" in a write. Adapters replace it with the store's own timestamp;
 * reads return times as milliseconds since the epoch.
 */
export const SERVER_TIME: unique symbol = Symbol('SERVER_TIME');

/**
 * Stands for "add this much to the number already stored" in a write, so two people writing at
 * once are both counted. A missing document or field starts at 0.
 */
export class Increment {
  public constructor(public readonly by: number) {}
}

/** What every store adapter's streams and commits fail with. */
export class StoreError extends Error {
  /**
   * @param kind Why it failed.
   * @param cause The provider's own error, for the log.
   */
  public constructor(
    public readonly kind: StoreErrorKind,
    cause?: unknown,
  ) {
    super(`Store: ${kind}`, { cause });
    this.name = 'StoreError';
  }
}

/** A stored document's fields, as plain values. */
export type StoreFields = Readonly<Record<string, unknown>>;

/** A document of a collection, with its id. */
export interface IStoredDocument {
  readonly id: string;
  readonly fields: StoreFields;
}

/** One write in an atomic commit. */
export type StoreWrite =
  | {
      readonly kind: StoreWriteKind.Set | StoreWriteKind.Merge | StoreWriteKind.Update;
      readonly path: string;
      readonly fields: StoreFields;
    }
  | { readonly kind: StoreWriteKind.Delete; readonly path: string };

/**
 * Port for live data (ADR-0006): documents and collections that push every change, and atomic
 * commits. Abstract class, so it doubles as the DI token. Streams stay open until unsubscribed and
 * error with a `StoreError` when the store refuses (for example, a vote before its reveal).
 */
export abstract class IRealtimeStore {
  /**
   * @param path A document path, e.g. `rooms/abc`.
   * @returns The document's fields after every change, or `null` while it doesn't exist.
   */
  public abstract watchDocument(path: string): Observable<StoreFields | null>;

  /**
   * @param path A collection path, e.g. `rooms/abc/stories`.
   * @param orderBy A field to sort by, ascending; unsorted (by id) when omitted.
   * @returns The collection's documents after every change.
   */
  public abstract watchCollection(
    path: string,
    orderBy?: string,
  ): Observable<readonly IStoredDocument[]>;

  /**
   * @param writes The writes to apply.
   * @returns Completes once every write is stored; errors, with nothing stored, otherwise.
   */
  public abstract commit(writes: readonly StoreWrite[]): Observable<void>;
}
