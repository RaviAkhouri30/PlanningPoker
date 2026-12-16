import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { StoryStatus } from '@shared/enums/story-status.enum';
import { aStory } from '../testing/room-fixtures';
import { StoryMenuAction, actionOfMenuId, statusOfMenuId, storyMenu } from './story-menu';

describe('storyMenu', () => {
  it('should offer Edit, the statuses with the current one checked, then Delete', () => {
    const entries = storyMenu(aStory('s1', { status: 'blocked' }));
    const group = entries.find((entry) => entry.kind === MenuEntryKind.Group);

    expect(entries.at(0)).toMatchObject({ id: StoryMenuAction.Edit, label: 'Edit story' });
    expect(entries.at(-1)).toMatchObject({ id: StoryMenuAction.Delete, danger: true });
    expect(group?.choices.filter((choice) => choice.checked).map((choice) => choice.id)).toEqual([
      StoryStatus.Blocked,
    ]);
    expect(group?.choices.every((choice) => choice.dot?.startsWith('var(--pp-'))).toBe(true);
  });

  it('should leave out "Estimated", which only accepting a card sets', () => {
    const group = storyMenu(aStory('s1')).find((entry) => entry.kind === MenuEntryKind.Group);

    expect(group?.choices.map((choice) => choice.label)).not.toContain('Estimated');
  });
});

describe('statusOfMenuId', () => {
  it('should read a status from its menu id when it is one', () => {
    expect(statusOfMenuId('needs-info')).toBe(StoryStatus.NeedsInfo);
  });

  it('should return null when the id is a command', () => {
    expect(statusOfMenuId(StoryMenuAction.Edit)).toBeNull();
  });
});

describe('actionOfMenuId', () => {
  it('should read a command from its menu id when it is one', () => {
    expect(actionOfMenuId('delete')).toBe(StoryMenuAction.Delete);
  });

  it('should return null when the id is a status', () => {
    expect(actionOfMenuId(StoryStatus.Blocked)).toBeNull();
  });
});
