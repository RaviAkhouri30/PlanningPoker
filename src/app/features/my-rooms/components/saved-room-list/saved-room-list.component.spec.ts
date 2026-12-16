import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RoomRole } from '@shared/enums/room-role.enum';
import { provideRouter } from '@angular/router';
import { type IRoomCard } from '../../models/i-room-card';
import { SavedRoomListComponent } from './saved-room-list.component';

describe('SavedRoomListComponent', () => {
  const room: IRoomCard = {
    id: 'r1',
    name: 'Sprint 42',
    code: 'X7K2-92',
    role: RoomRole.Moderator,
    isModerator: true,
    roleLabel: 'Moderator',
    visitLabel: 'Opened yesterday',
    retired: false,
    open: ['/', 'r', 'r1'],
  };

  function render(
    rooms: readonly IRoomCard[],
    busy = false,
  ): {
    element: HTMLElement;
    forgotten: string[];
    backedUp: string[];
  } {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SavedRoomListComponent);
    const forgotten: string[] = [];
    const backedUp: string[] = [];
    fixture.componentInstance.forgetRoom.subscribe((id) => forgotten.push(id));
    fixture.componentInstance.backupRoom.subscribe((id) => backedUp.push(id));
    fixture.componentRef.setInput('rooms', rooms);
    fixture.componentRef.setInput('busy', busy);
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, forgotten, backedUp };
  }

  it('should show the name, role, last visit, code and a link to the room', () => {
    const { element } = render([room]);

    expect(element.querySelector('h2')?.textContent).toBe('Sprint 42');
    expect(element.textContent).toContain('Moderator');
    expect(element.textContent).toContain('Opened yesterday');
    expect(element.textContent).toContain('X7K2-92');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/r/r1');
  });

  it('should leave the code out when the room has none', () => {
    expect(render([{ ...room, code: '' }]).element.querySelector('.room__code')).toBeNull();
  });

  async function pickFromMenu(element: HTMLElement, label: string): Promise<void> {
    element.querySelector<HTMLButtonElement>('.menu-trigger')?.click();
    await TestBed.inject(ApplicationRef).whenStable();
    [...element.querySelectorAll<HTMLElement>('[role^="menuitem"]')]
      .find((item) => item.textContent.trim() === label)
      ?.click();
  }

  function menuLabels(element: HTMLElement): readonly string[] {
    element.querySelector<HTMLButtonElement>('.menu-trigger')?.click();
    TestBed.inject(ApplicationRef).tick();
    return [...element.querySelectorAll<HTMLElement>('[role^="menuitem"]')].map((item) =>
      item.textContent.trim(),
    );
  }

  it('should ask to forget the room when Forget is picked from its menu', async () => {
    const { element, forgotten } = render([room]);

    await pickFromMenu(element, 'Forget');

    expect(forgotten).toEqual(['r1']);
  });

  it('should ask to back the room up when Back up as CSV is picked from its menu', async () => {
    const { element, backedUp } = render([room]);

    await pickFromMenu(element, 'Back up as CSV');

    expect(backedUp).toEqual(['r1']);
  });

  it('should drop a backup pick when a backup is being made', async () => {
    const { element, backedUp } = render([room], true);

    await pickFromMenu(element, 'Back up as CSV');

    expect(backedUp).toEqual([]);
  });

  it('should drop a forget pick when a room is being removed', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SavedRoomListComponent);
    const forgotten: string[] = [];
    fixture.componentInstance.forgetRoom.subscribe((id) => forgotten.push(id));
    fixture.componentRef.setInput('rooms', [room]);
    fixture.componentRef.setInput('removing', true);
    fixture.detectChanges();

    await pickFromMenu(fixture.nativeElement as HTMLElement, 'Forget');

    expect(forgotten).toEqual([]);
  });

  it('should make Open the primary button on the most recent room only', () => {
    const { element } = render([room, { ...room, id: 'r2', name: 'Sprint 43' }]);

    const opens = [...element.querySelectorAll('a[aria-label^="Open"]')];

    expect(opens.map((open) => open.classList.contains('btn--primary'))).toEqual([true, false]);
  });

  it('should colour the role badge by role', () => {
    const { element } = render([room]);

    expect(element.querySelector('.room__role')?.getAttribute('data-role')).toBe('moderator');
  });

  it('should end with a tile that starts a new room', () => {
    const { element } = render([room]);

    expect(element.querySelector('.new__link')?.textContent).toContain('Start a new room');
  });

  it('should offer only Forget and no Open for a retired room', () => {
    const { element } = render([{ ...room, retired: true }]);

    expect(menuLabels(element)).toEqual(['Forget']);
    expect(element.querySelector('[aria-label="Open Sprint 42"]')).toBeNull();
  });
});
