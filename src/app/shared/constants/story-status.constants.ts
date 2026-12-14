import { StoryStatus } from '@shared/enums/story-status.enum';

/** How each status reads in the room and in backups. */
export const STORY_STATUS_LABELS: ReadonlyMap<StoryStatus, string> = new Map([
  [StoryStatus.Pending, 'To estimate'],
  [StoryStatus.Done, 'Estimated'],
  [StoryStatus.Skipped, 'Skipped'],
  [StoryStatus.NeedsInfo, 'Needs info'],
  [StoryStatus.Blocked, 'Blocked'],
  [StoryStatus.Deferred, 'Deferred'],
  [StoryStatus.Split, 'Split'],
  [StoryStatus.Dropped, 'Dropped'],
]);

/**
 * Statuses that still need work, so the story stays on the Active tab and doesn't count as
 * settled. The rest (estimated, skipped, split, dropped) are finished.
 */
export const OPEN_STORY_STATUSES: ReadonlySet<StoryStatus> = new Set([
  StoryStatus.Pending,
  StoryStatus.NeedsInfo,
  StoryStatus.Blocked,
  StoryStatus.Deferred,
]);

/**
 * What the moderator may set by hand from a story's menu, in menu order: every status but
 * "Estimated", which only accepting a card sets (and "Voting", which is the round, not a status).
 */
export const MANUAL_STORY_STATUSES: readonly StoryStatus[] = [
  StoryStatus.Pending,
  StoryStatus.NeedsInfo,
  StoryStatus.Blocked,
  StoryStatus.Deferred,
  StoryStatus.Split,
  StoryStatus.Skipped,
  StoryStatus.Dropped,
];
