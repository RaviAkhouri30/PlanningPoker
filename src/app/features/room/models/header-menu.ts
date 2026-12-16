import { THEME_LABELS } from '@shared/constants/theme.constants';
import { IconName } from '@shared/enums/icon-name.enum';
import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { ThemeMode } from '@shared/enums/theme-mode.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';

/** The header menu's commands. */
export enum HeaderMenuAction {
  AddStory = 'add-story',
  MyRooms = 'my-rooms',
  Tour = 'tour',
  Theme = 'theme',
}

const ACTIONS: ReadonlyMap<string, HeaderMenuAction> = new Map(
  Object.values(HeaderMenuAction).map((action) => [action, action]),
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

/** The theme's icon in the menu, as on the header's theme button. */
const THEME_ICONS: ReadonlyMap<ThemeMode, IconName> = new Map([
  [ThemeMode.System, IconName.Monitor],
  [ThemeMode.Light, IconName.Sun],
  [ThemeMode.Dark, IconName.Moon],
]);

/**
 * @param canAddStory Whether to offer Add story (the moderator only).
 * @param theme The theme now, which the last entry names and steps on from.
 * @returns The header's "⋯" menu: Add story, My rooms, Take the tour, and the theme. Wide screens
 * also have a theme button; a phone hides it to keep room for the room's name and code.
 */
export function headerMenu(canAddStory: boolean, theme: ThemeMode): readonly MenuEntry[] {
  const themeEntry: MenuEntry = {
    kind: MenuEntryKind.Action,
    id: HeaderMenuAction.Theme,
    label: `Theme: ${THEME_LABELS.get(theme) ?? ''}`,
    icon: THEME_ICONS.get(theme) ?? IconName.Monitor,
  };
  return [...(canAddStory ? [ADD_STORY] : []), MY_ROOMS, TOUR, themeEntry];
}

/** @returns The command a menu id names, or `null`. */
export function headerActionOf(id: string): HeaderMenuAction | null {
  return ACTIONS.get(id) ?? null;
}
