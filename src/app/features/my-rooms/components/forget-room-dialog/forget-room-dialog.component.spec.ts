import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { RoomRole } from '@shared/enums/room-role.enum';
import { type IRoomCard } from '../../models/i-room-card';
import { ForgetRoomDialogComponent } from './forget-room-dialog.component';

describe('ForgetRoomDialogComponent', () => {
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
  let fixture: ComponentFixture<ForgetRoomDialogComponent>;

  function render(current: IRoomCard | null): HTMLDialogElement {
    fixture = TestBed.createComponent(ForgetRoomDialogComponent);
    fixture.componentRef.setInput('room', current);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  }

  function button(dialog: HTMLDialogElement, label: string): HTMLButtonElement {
    return [...dialog.querySelectorAll('button')].find((b) =>
      b.textContent.trim().startsWith(label),
    )!;
  }

  it('should stay closed when no room is being forgotten', () => {
    expect(render(null).hasAttribute('open')).toBe(false);
  });

  it('should say the room is deleted for everyone when the guest moderates it', () => {
    const dialog = render(room);

    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.querySelector('h2')?.textContent).toBe('Delete Sprint 42 for everyone?');
    expect(dialog.textContent).toContain('permanently deletes the room');
    expect(dialog.textContent).toContain("can't be undone");
  });

  it('should say only the seat and votes go, and show the code, when someone else moderates', () => {
    const dialog = render({ ...room, isModerator: false });

    expect(dialog.querySelector('h2')?.textContent).toBe('Leave Sprint 42?');
    expect(dialog.textContent).toContain('The room stays');
    expect(dialog.querySelector('.keep__code')?.textContent).toBe('X7K2-92');
  });

  it('should ask for the link only when the room has no code', () => {
    const dialog = render({ ...room, isModerator: false, code: '' });

    expect(dialog.querySelector('.keep')?.textContent).not.toContain('code');
  });

  it.each([
    [true, 'Hold to delete permanently'],
    [false, 'Hold to leave permanently'],
  ])('should confirm when the hold button fires (moderator: %s)', (isModerator, label) => {
    const dialog = render({ ...room, isModerator });
    const confirmed = vi.fn();
    fixture.componentInstance.confirmForget.subscribe(confirmed);

    button(dialog, label).click();

    expect(confirmed).toHaveBeenCalledTimes(1);
  });

  it('should close without forgetting when Keep it is pressed', () => {
    const dialog = render(room);
    const closed = vi.fn();
    const confirmed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.componentInstance.confirmForget.subscribe(confirmed);

    button(dialog, 'Keep it').click();

    expect(closed).toHaveBeenCalledTimes(1);
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('should close when Escape cancels the dialog', () => {
    const dialog = render(room);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    dialog.dispatchEvent(new Event('cancel'));

    expect(closed).toHaveBeenCalledTimes(1);
  });
});
