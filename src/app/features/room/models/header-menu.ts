import { IconName } from '@shared/enums/icon-name.enum';
import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';

/** The header menu's commands. */
export enum HeaderMenuAction {
  AddStory = 'add-story',
  MyRooms = 'my-rooms',
  Tour = 'tour',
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

/**
 * @param canAddStory Whether to offer Add story (the moderator only).
 * @returns The header's "⋯" menu: Add story, My rooms, Take the tour. The theme has its own
 * button beside it.
 */
export function headerMenu(canAddStory: boolean): readonly MenuEntry[] {
  return [...(canAddStory ? [ADD_STORY] : []), MY_ROOMS, TOUR];
}

/** @returns The command a menu id names, or `null`. */
export function headerActionOf(id: string): HeaderMenuAction | null {
  return ACTIONS.get(id) ?? null;
}
