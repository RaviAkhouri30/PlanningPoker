/** Where a story stands, as the stories table shows it (its pill's `data-status`). */
export enum StoryRowStatus {
  Voting = 'voting',
  Open = 'open',
  Estimated = 'estimated',
  Skipped = 'skipped',
  NeedsInfo = 'needs-info',
  Blocked = 'blocked',
  Deferred = 'deferred',
  Split = 'split',
  Dropped = 'dropped',
}
