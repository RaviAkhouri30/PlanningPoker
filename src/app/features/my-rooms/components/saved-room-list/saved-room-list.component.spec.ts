import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { type IRoomCard } from '../../models/i-room-card';
import { SavedRoomListComponent } from './saved-room-list.component';

describe('SavedRoomListComponent', () => {
  const room: IRoomCard = {
    id: 'r1',
    name: 'Sprint 42',
    code: 'X7K2-92',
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
    expect(render([{ ...room, code: '' }]).element.textContent).not.toContain('Code');
  });

  it('should ask to forget the room when Forget is pressed', () => {
    const { element, forgotten } = render([room]);

    element.querySelector<HTMLButtonElement>('button')?.click();

    expect(forgotten).toEqual(['r1']);
  });

  it('should ask to back the room up when its CSV button is pressed', () => {
    const { element, backedUp } = render([room]);

    element.querySelector<HTMLButtonElement>('[aria-label="Back up Sprint 42 as CSV"]')?.click();

    expect(backedUp).toEqual(['r1']);
  });

  it('should hold the CSV button when a backup is being made', () => {
    const { element } = render([room], true);

    expect(
      element.querySelector<HTMLButtonElement>('[aria-label="Back up Sprint 42 as CSV"]')?.disabled,
    ).toBe(true);
  });

  it('should offer only Forget for a retired room', () => {
    const { element } = render([{ ...room, retired: true }]);

    expect(element.querySelector('[aria-label="Forget Sprint 42"]')).not.toBeNull();
    expect(element.querySelector('[aria-label="Back up Sprint 42 as CSV"]')).toBeNull();
    expect(element.querySelector('[aria-label="Open Sprint 42"]')).toBeNull();
  });
});
