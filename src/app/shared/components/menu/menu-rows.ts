import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import {
  type IMenuAction,
  type IMenuChoice,
  type MenuEntry,
} from '@shared/interfaces/i-menu-entry';

/** A focusable item and its place in the keyboard order. */
export interface IMenuSlot<T> {
  readonly item: T;
  readonly index: number;
}

/** A menu entry as the template draws it, with each item's keyboard index. */
export type MenuRow =
  | { readonly kind: MenuEntryKind.Action; readonly slot: IMenuSlot<IMenuAction> }
  | {
      readonly kind: MenuEntryKind.Group;
      readonly label: string;
      readonly slots: readonly IMenuSlot<IMenuChoice>[];
    }
  | { readonly kind: MenuEntryKind.Separator };

/** The rows to draw and the labels of the focusable items, in keyboard order. */
export interface IMenuLayout {
  readonly rows: readonly MenuRow[];
  readonly labels: readonly string[];
}

/** @returns `entries` numbered in the order the arrow keys move through them. */
export function layoutMenu(entries: readonly MenuEntry[]): IMenuLayout {
  const labels: string[] = [];
  const slot = <T extends { readonly label: string }>(item: T): IMenuSlot<T> => {
    labels.push(item.label);
    return { item, index: labels.length - 1 };
  };
  const rows = entries.map((entry): MenuRow => {
    switch (entry.kind) {
      case MenuEntryKind.Action:
        return { kind: entry.kind, slot: slot(entry) };
      case MenuEntryKind.Group:
        return { kind: entry.kind, label: entry.label, slots: entry.choices.map(slot) };
      default:
        return { kind: entry.kind };
    }
  });
  return { rows, labels };
}

/**
 * @returns The next item whose label starts with `letter`, after `from` and wrapping round, or
 *   `null` (type-ahead, as WAI-ARIA's menu pattern describes).
 */
export function matchLetter(
  labels: readonly string[],
  letter: string,
  from: number,
): number | null {
  const wanted = letter.toLocaleLowerCase();
  for (let step = 1; step <= labels.length; step++) {
    const index = (from + step) % labels.length;
    if (labels.at(index)?.toLocaleLowerCase().startsWith(wanted) === true) {
      return index;
    }
  }
  return null;
}
