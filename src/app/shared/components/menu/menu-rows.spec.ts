import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { type MenuEntry } from '@shared/interfaces/i-menu-entry';
import { layoutMenu, matchLetter } from './menu-rows';

const ENTRIES: readonly MenuEntry[] = [
  { kind: MenuEntryKind.Action, id: 'edit', label: 'Edit story' },
  {
    kind: MenuEntryKind.Group,
    label: 'Status',
    choices: [
      { id: 'pending', label: 'To estimate', checked: true },
      { id: 'blocked', label: 'Blocked', checked: false },
    ],
  },
  { kind: MenuEntryKind.Separator },
  { kind: MenuEntryKind.Action, id: 'delete', label: 'Delete story', danger: true },
];

describe('layoutMenu', () => {
  it('should number the focusable items in keyboard order, skipping separators', () => {
    const layout = layoutMenu(ENTRIES);

    expect(layout.labels).toEqual(['Edit story', 'To estimate', 'Blocked', 'Delete story']);
    expect(layout.rows.map((row) => row.kind)).toEqual([
      MenuEntryKind.Action,
      MenuEntryKind.Group,
      MenuEntryKind.Separator,
      MenuEntryKind.Action,
    ]);
  });

  it('should give each choice in a group its own index when the group has several', () => {
    const group = layoutMenu(ENTRIES).rows.at(1);

    expect(group?.kind === MenuEntryKind.Group && group.slots.map((slot) => slot.index)).toEqual([
      1, 2,
    ]);
  });
});

describe('matchLetter', () => {
  const labels = ['Edit', 'Blocked', 'Deferred', 'Delete'];

  it('should find the next label starting with the letter when one follows', () => {
    expect(matchLetter(labels, 'd', 0)).toBe(2);
  });

  it('should wrap round to the start when the match is before the focus', () => {
    expect(matchLetter(labels, 'E', 3)).toBe(0);
  });

  it('should return null when no label starts with the letter', () => {
    expect(matchLetter(labels, 'z', 0)).toBeNull();
  });
});
