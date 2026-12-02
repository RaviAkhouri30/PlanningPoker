/** Where a story is in the session; stored in `stories.status` (`firestore.rules` mirrors it). */
export enum StoryStatus {
  /** Waiting for a vote: "To estimate". */
  Pending = 'pending',
  /** Has an accepted estimate. Set only by accepting a card. */
  Done = 'done',
  Skipped = 'skipped',
  /** The team needs more detail before it can estimate. */
  NeedsInfo = 'needs-info',
  /** Waiting on something outside the team. */
  Blocked = 'blocked',
  /** Moved to a later session. */
  Deferred = 'deferred',
  /** Broken into smaller stories. */
  Split = 'split',
  /** Won't be done: declined or no longer needed. */
  Dropped = 'dropped',
}
