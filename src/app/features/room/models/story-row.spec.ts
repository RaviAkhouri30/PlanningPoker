import { aStory } from '../testing/room-fixtures';
import { StoryRowStatus } from './story-row-status.enum';
import { storyRows } from './story-row';

describe('storyRows', () => {
  it('should mark each story by where it stands when given the active one', () => {
    const rows = storyRows(
      [
        aStory('s1'),
        aStory('s2'),
        aStory('s3', { status: 'done', estimate: '5' }),
        aStory('s4', { status: 'skipped' }),
      ],
      's1',
    );

    expect(rows.map((row) => [row.status, row.statusLabel, row.pickLabel])).toEqual([
      [StoryRowStatus.Voting, 'Voting', null],
      [StoryRowStatus.Open, 'To estimate', 'Vote'],
      [StoryRowStatus.Estimated, 'Estimated', 'Re-estimate'],
      [StoryRowStatus.Skipped, 'Skipped', 'Re-estimate'],
    ]);
  });

  it('should label the statuses set by hand, offering a vote on open ones', () => {
    const rows = storyRows(
      [
        aStory('s1', { status: 'needs-info' }),
        aStory('s2', { status: 'blocked' }),
        aStory('s3', { status: 'deferred' }),
        aStory('s4', { status: 'split' }),
        aStory('s5', { status: 'dropped' }),
      ],
      null,
    );

    expect(rows.map((row) => [row.status, row.statusLabel, row.pickLabel])).toEqual([
      [StoryRowStatus.NeedsInfo, 'Needs info', 'Vote'],
      [StoryRowStatus.Blocked, 'Blocked', 'Vote'],
      [StoryRowStatus.Deferred, 'Deferred', 'Vote'],
      [StoryRowStatus.Split, 'Split', 'Re-estimate'],
      [StoryRowStatus.Dropped, 'Dropped', 'Re-estimate'],
    ]);
  });

  it('should leave every pending story open when nothing is being voted on', () => {
    expect(storyRows([aStory('s1')], null).at(0)?.status).toBe(StoryRowStatus.Open);
  });
});
