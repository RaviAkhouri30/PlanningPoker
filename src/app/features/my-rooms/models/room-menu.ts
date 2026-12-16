import { IconName } from '@shared/enums/icon-name.enum';
import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';
import { type IRoomCard } from './i-room-card';

/** What a room card's ⋮ menu can ask for; the values are the menu item ids. */
export enum RoomMenuAction {
  /** Save the room's stories as a CSV file. */
  BackUp = 'back-up',
  /** Delete the room (its moderator) or leave it (anyone else): the page asks first. */
  Forget = 'forget',
}

/** The menu ids, for reading a pick back as an action. */
const ACTIONS: ReadonlyMap<string, RoomMenuAction> = new Map(
  Object.values(RoomMenuAction).map((action) => [action, action]),
);

/** @returns The action a menu pick stands for, or `null` for an id this menu never gives. */
export function roomMenuAction(id: string): RoomMenuAction | null {
  return ACTIONS.get(id) ?? null;
}

/**
 * The ⋮ menu of a room card: Back up as CSV, then Forget. A retired room can only be forgotten
 * (its data can't be read any more, ADR-0017).
 * @returns The menu's entries.
 */
export function roomMenu(room: IRoomCard): readonly MenuEntry[] {
  const forget: MenuEntry = {
    kind: MenuEntryKind.Action,
    id: RoomMenuAction.Forget,
    label: 'Forget',
    icon: IconName.Trash,
    danger: true,
  };
  if (room.retired) {
    return [forget];
  }
  return [
    {
      kind: MenuEntryKind.Action,
      id: RoomMenuAction.BackUp,
      label: 'Back up as CSV',
      icon: IconName.Download,
    },
    { kind: MenuEntryKind.Separator },
    forget,
  ];
}
