import { STORY_STATUS_LABELS } from '@shared/constants/story-status.constants';
import { StoryStatus } from '@shared/enums/story-status.enum';
import { type Story } from '@shared/models/story.model';
import { StoryRowStatus } from './story-row-status.enum';

/** One row of the stories table, ready to show. */
export interface IStoryRow {
  readonly story: Story;
  readonly status: StoryRowStatus;
  /** e.g. "To estimate". */
  readonly statusLabel: string;
  /** The moderator's button: "Vote" or "Re-estimate", or `null` for the story being voted on. */
  readonly pickLabel: string | null;
}

/** The row status for each stored status; "Voting" is the round, not a stored status. */
const ROW_STATUSES: ReadonlyMap<StoryStatus, StoryRowStatus> = new Map([
  [StoryStatus.Pending, StoryRowStatus.Open],
  [StoryStatus.Done, StoryRowStatus.Estimated],
  [StoryStatus.Skipped, StoryRowStatus.Skipped],
  [StoryStatus.NeedsInfo, StoryRowStatus.NeedsInfo],
  [StoryStatus.Blocked, StoryRowStatus.Blocked],
  [StoryStatus.Deferred, StoryRowStatus.Deferred],
  [StoryStatus.Split, StoryRowStatus.Split],
  [StoryStatus.Dropped, StoryRowStatus.Dropped],
]);

const VOTING_LABEL = 'Voting';
const PICK_LABEL = 'Vote';
const REPICK_LABEL = 'Re-estimate';

/**
 * @param stories The stories the current tab lists.
 * @param activeId The story being voted on, if any.
 * @returns A row per story with its status and the moderator's action.
 */
export function storyRows(stories: readonly Story[], activeId: string | null): IStoryRow[] {
  return stories.map((story) => {
    if (story.id === activeId) {
      return { story, status: StoryRowStatus.Voting, statusLabel: VOTING_LABEL, pickLabel: null };
    }
    return {
      story,
      status: ROW_STATUSES.get(story.status) ?? StoryRowStatus.Open,
      statusLabel: STORY_STATUS_LABELS.get(story.status) ?? '',
      // A settled story is voted on again; one still open is voted on for the first time.
      pickLabel: story.isOpen ? PICK_LABEL : REPICK_LABEL,
    };
  });
}
