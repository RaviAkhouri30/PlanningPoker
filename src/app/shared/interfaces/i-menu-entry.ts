import { type IconName } from '@shared/enums/icon-name.enum';
import { type MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';

/** A command in a menu: "Edit story", "Delete story". */
export interface IMenuAction {
  readonly kind: MenuEntryKind.Action;
  /** What `itemPick` emits. */
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  /** Destructive: drawn in the danger colour. */
  readonly danger?: boolean;
}

/** One of a set of choices, the current one checked: a story's status. */
export interface IMenuChoice {
  /** What `itemPick` emits. */
  readonly id: string;
  readonly label: string;
  readonly checked: boolean;
  /** A CSS colour (a `--pp-*` variable) for the dot before the label, if any. */
  readonly dot?: string;
}

/** A labelled set of choices, one of which is checked (`menuitemradio`). */
export interface IMenuGroup {
  readonly kind: MenuEntryKind.Group;
  readonly label: string;
  readonly choices: readonly IMenuChoice[];
}

/** A line between parts of the menu. */
export interface IMenuSeparator {
  readonly kind: MenuEntryKind.Separator;
}

/** Anything a menu lists. */
export type MenuEntry = IMenuAction | IMenuGroup | IMenuSeparator;
