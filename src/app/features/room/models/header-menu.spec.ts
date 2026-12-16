import { MenuEntryKind } from '@shared/enums/menu-entry-kind.enum';
import { HeaderMenuAction, headerActionOf, headerMenu } from './header-menu';

describe('headerMenu', () => {
  it('should offer Add story first to the moderator, then My rooms and the tour', () => {
    const entries = headerMenu(true);

    expect(entries.map((entry) => entry.kind === MenuEntryKind.Action && entry.id)).toEqual([
      HeaderMenuAction.AddStory,
      HeaderMenuAction.MyRooms,
      HeaderMenuAction.Tour,
    ]);
  });

  it('should leave out Add story for someone who does not moderate', () => {
    expect(headerMenu(false)).toHaveLength(2);
  });
});

describe('header menu ids', () => {
  it('should read a command back from its id, and nothing from another id', () => {
    expect(headerActionOf('tour')).toBe(HeaderMenuAction.Tour);
    expect(headerActionOf('theme-dark')).toBeNull();
  });
});
