import { THEME_CYCLE, THEME_LABELS } from '@shared/constants/theme.constants';
import { IconName } from '@shared/enums/icon-name.enum';
import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { type ThemeMode } from '@shared/enums/theme-mode.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';

/** The header menu's commands. */
export enum HeaderMenuAction {
  AddStory = 'add-story',
  MyRooms = 'my-rooms',
  Tour = 'tour',
}

/** A theme choice's id is the mode with this prefix. */
const THEME_PREFIX = 'theme-';

const ACTIONS: ReadonlyMap<string, HeaderMenuAction> = new Map(
  Object.values(HeaderMenuAction).map((action) => [action, action]),
);
const THEMES: ReadonlyMap<string, ThemeMode> = new Map(
  THEME_CYCLE.map((mode) => [`${THEME_PREFIX}${mode}`, mode]),
);

const ADD_STORY: MenuEntry = {
  kind: MenuEntryKind.Action,
  id: HeaderMenuAction.AddStory,
  label: 'Add story',
  icon: IconName.Plus,
};
const MY_ROOMS: MenuEntry = {
  kind: MenuEntryKind.Action,
  id: HeaderMenuAction.MyRooms,
  label: 'My rooms',
  icon: IconName.Cards,
};
const TOUR: MenuEntry = {
  kind: MenuEntryKind.Action,
  id: HeaderMenuAction.Tour,
  label: 'Take the tour',
  icon: IconName.Help,
};

/**
 * @param canAddStory Whether to offer Add story (the moderator only).
 * @param theme The theme in use, checked.
 * @returns The header's "⋯" menu: Add story, My rooms, Take the tour, then the theme.
 */
export function headerMenu(canAddStory: boolean, theme: ThemeMode): readonly MenuEntry[] {
  return [
    ...(canAddStory ? [ADD_STORY] : []),
    MY_ROOMS,
    TOUR,
    { kind: MenuEntryKind.Separator },
    themeGroup(theme),
  ];
}

/** @returns The command a menu id names, or `null`. */
export function headerActionOf(id: string): HeaderMenuAction | null {
  return ACTIONS.get(id) ?? null;
}

/** @returns The theme a menu id names, or `null`. */
export function themeOf(id: string): ThemeMode | null {
  return THEMES.get(id) ?? null;
}

/** @returns The theme choices, `theme` checked. */
function themeGroup(theme: ThemeMode): MenuEntry {
  return {
    kind: MenuEntryKind.Group,
    label: 'Theme',
    choices: THEME_CYCLE.map((mode) => ({
      id: `${THEME_PREFIX}${mode}`,
      label: THEME_LABELS.get(mode) ?? mode,
      checked: mode === theme,
    })),
  };
}
