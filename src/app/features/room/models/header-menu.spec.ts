import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { ThemeMode } from '@shared/enums/theme-mode.enum';
import { HeaderMenuAction, headerActionOf, headerMenu } from './header-menu';

describe('headerMenu', () => {
  it('should offer Add story first to the moderator, then My rooms, the tour and the theme', () => {
    const entries = headerMenu(true, ThemeMode.System);

    expect(entries.map((entry) => entry.kind === MenuEntryKind.Action && entry.id)).toEqual([
      HeaderMenuAction.AddStory,
      HeaderMenuAction.MyRooms,
      HeaderMenuAction.Tour,
      HeaderMenuAction.Theme,
    ]);
  });

  it('should leave out Add story for someone who does not moderate', () => {
    expect(headerMenu(false, ThemeMode.System)).toHaveLength(3);
  });

  it.each([
    [ThemeMode.System, 'Theme: System'],
    [ThemeMode.Light, 'Theme: Light'],
    [ThemeMode.Dark, 'Theme: Dark'],
  ])('should name the theme now when it is %s', (theme, label) => {
    const entry = headerMenu(false, theme).at(-1);

    expect(entry?.kind === MenuEntryKind.Action && entry.label).toBe(label);
  });
});

describe('header menu ids', () => {
  it('should read a command back from its id, and nothing from another id', () => {
    expect(headerActionOf('tour')).toBe(HeaderMenuAction.Tour);
    expect(headerActionOf('theme-dark')).toBeNull();
  });
});
