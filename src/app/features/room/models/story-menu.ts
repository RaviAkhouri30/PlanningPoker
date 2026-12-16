import {
  MANUAL_STORY_STATUSES,
  STORY_STATUS_LABELS,
} from '@shared/constants/story-status.constants';
import { IconName } from '@shared/enums/icon-name.enum';
import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { StoryStatus } from '@shared/enums/story-status.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';
import { type Story } from '@shared/models/story.model';

/** The story menu's commands besides the statuses. */
export enum StoryMenuAction {
  Edit = 'edit',
  Delete = 'delete',
}

/** Each status's dot in the menu, from the palette. */
const STATUS_DOTS: ReadonlyMap<StoryStatus, string> = new Map([
  [StoryStatus.Pending, 'var(--pp-text-muted)'],
  [StoryStatus.NeedsInfo, 'var(--pp-warning)'],
  [StoryStatus.Blocked, 'var(--pp-danger)'],
  [StoryStatus.Deferred, 'var(--pp-text-faint)'],
  [StoryStatus.Split, 'var(--pp-animal-blue)'],
  [StoryStatus.Skipped, 'var(--pp-band-none)'],
  [StoryStatus.Dropped, 'var(--pp-band-none)'],
]);

const STATUS_GROUP_LABEL = 'Status';

/** @returns The moderator's menu for `story`: Edit, the statuses (its own checked), Delete. */
export function storyMenu(story: Story): readonly MenuEntry[] {
  return [
    {
      kind: MenuEntryKind.Action,
      id: StoryMenuAction.Edit,
      label: 'Edit story',
      icon: IconName.Edit,
    },
    { kind: MenuEntryKind.Separator },
    {
      kind: MenuEntryKind.Group,
      label: STATUS_GROUP_LABEL,
      choices: MANUAL_STORY_STATUSES.map((status) => ({
        id: status,
        label: STORY_STATUS_LABELS.get(status) ?? status,
        checked: story.status === status,
        dot: STATUS_DOTS.get(status) ?? '',
      })),
    },
    { kind: MenuEntryKind.Separator },
    {
      kind: MenuEntryKind.Action,
      id: StoryMenuAction.Delete,
      label: 'Delete story',
      icon: IconName.Trash,
      danger: true,
    },
  ];
}

/** Menu ids back to what they name. */
const ACTIONS: ReadonlyMap<string, StoryMenuAction> = new Map(
  Object.values(StoryMenuAction).map((action) => [action, action]),
);
const STATUSES: ReadonlyMap<string, StoryStatus> = new Map(
  MANUAL_STORY_STATUSES.map((status) => [status, status]),
);

/** @returns The command a menu id names, or `null` for a status. */
export function actionOfMenuId(id: string): StoryMenuAction | null {
  return ACTIONS.get(id) ?? null;
}

/** @returns The status a menu id names, or `null` for a command. */
export function statusOfMenuId(id: string): StoryStatus | null {
  return STATUSES.get(id) ?? null;
}
