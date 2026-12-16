import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { ThemeMode } from '@shared/enums/theme-mode.enum';
import { HeaderMenuAction, headerActionOf, headerMenu, themeOf } from './header-menu';

describe('headerMenu', () => {
  it('should offer Add story first to the moderator, then My rooms, the tour and the theme', () => {
    const entries = headerMenu(true, ThemeMode.Dark);
    const theme = entries.at(-1);

    expect(
      entries.slice(0, 3).map((entry) => entry.kind === MenuEntryKind.Action && entry.id),
    ).toEqual([HeaderMenuAction.AddStory, HeaderMenuAction.MyRooms, HeaderMenuAction.Tour]);
    expect(
      theme?.kind === MenuEntryKind.Group &&
        theme.choices.filter((c) => c.checked).map((c) => c.label),
    ).toEqual(['Dark']);
  });

  it('should leave out Add story for someone who does not moderate', () => {
    expect(headerMenu(false, ThemeMode.System)).toHaveLength(4);
  });
});

describe('header menu ids', () => {
  it('should read a command or a theme back from its id', () => {
    expect(headerActionOf('tour')).toBe(HeaderMenuAction.Tour);
    expect(headerActionOf('theme-dark')).toBeNull();
    expect(themeOf('theme-dark')).toBe(ThemeMode.Dark);
    expect(themeOf('tour')).toBeNull();
  });
});
