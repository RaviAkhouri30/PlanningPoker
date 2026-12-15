/** Why the store couldn't do something, independent of the provider. */
export enum StoreErrorKind {
  /**
   * The store's rules refused it: it isn't allowed, a limit was reached, or the whole app is paused
   * for the day (ADR-0015).
   */
  Denied = 'denied',
  Unknown = 'unknown',
}
