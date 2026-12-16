import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ThemeService } from '@shared/services/theme.service';
import { TEST_NOW, testBackendProviders } from '@shared/testing/test-backend';
import { RoomView } from '../../models/room-view.builder';
import { TimerPhase } from '../../models/timer-phase.enum';
import { aPerson, aRoom, aState } from '../../testing/room-fixtures';
import { RoomHeaderComponent } from './room-header.component';

describe('RoomHeaderComponent', () => {
  let fixture: ComponentFixture<RoomHeaderComponent>;
  let header: HTMLElement;
  let events: string[];

  function render(isModerator = true, people = 2): void {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    fixture = TestBed.createComponent(RoomHeaderComponent);
    const state = aState({
      people: Array.from({ length: people }, (_, index) => aPerson(`p${String(index)}`)),
    });
    fixture.componentRef.setInput('room', aRoom());
    fixture.componentRef.setInput('online', RoomView.seats(state, TEST_NOW));
    fixture.componentRef.setInput('timer', '00:30');
    fixture.componentRef.setInput('timerPhase', TimerPhase.Warning);
    fixture.componentRef.setInput('timeLeft', 0.5);
    fixture.componentRef.setInput('isModerator', isModerator);
    events = [];
    const component = fixture.componentInstance;
    component.invite.subscribe(() => events.push('invite'));
    component.copyLink.subscribe(() => events.push('copy'));
    component.settings.subscribe(() => events.push('settings'));
    component.addStory.subscribe(() => events.push('add'));
    component.myRooms.subscribe(() => events.push('rooms'));
    component.tourStart.subscribe(() => events.push('tour'));
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.detectChanges();
    header = fixture.nativeElement as HTMLElement;
  }

  afterEach(() => {
    header.remove();
  });

  const byLabel = (label: string): HTMLButtonElement | null =>
    header.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);

  async function pick(label: string): Promise<void> {
    byLabel('More')?.click();
    await fixture.whenStable();
    [...header.querySelectorAll<HTMLElement>('[role^="menuitem"]')]
      .find((item) => item.textContent.trim() === label)
      ?.click();
    await fixture.whenStable();
  }

  it('should show the room, its code, who is here and the timer with its ring', () => {
    render();

    expect(header.querySelector('.bar__name')?.textContent).toBe('Sprint 42');
    expect(header.querySelector('.bar__code')?.textContent).toContain('AAAA-AAAA');
    expect(header.querySelector('.presence')?.getAttribute('aria-label')).toBe('2 here');
    expect(header.querySelector('[role="timer"]')?.textContent).toContain('00:30');
    expect(header.querySelector('[role="timer"]')?.getAttribute('data-phase')).toBe('warning');
    expect(header.querySelector('.bar__ring-fill')?.getAttribute('stroke-dashoffset')).toBe('28.3');
  });

  it('should stack four faces and count the rest when more are here', () => {
    render(true, 6);

    expect(header.querySelectorAll('.presence__face')).toHaveLength(4);
    expect(header.querySelector('.presence__more')?.textContent).toBe('+2');
  });

  it('should ask for the invite, the link and Room settings', () => {
    render();

    header.querySelector<HTMLButtonElement>('.bar__invite')?.click();
    header.querySelector<HTMLButtonElement>('.bar__code')?.click();
    byLabel('Room settings')?.click();

    expect(events).toEqual(['invite', 'copy', 'settings']);
  });

  it.each([
    ['Add story', 'add'],
    ['My rooms', 'rooms'],
    ['Take the tour', 'tour'],
  ])('should ask for %s from the menu', async (label, event) => {
    render();

    await pick(label);

    expect(events).toEqual([event]);
  });

  it('should switch the theme from its own button, beside Room settings', () => {
    render();
    const cycle = vi.spyOn(TestBed.inject(ThemeService), 'cycle');

    byLabel('Theme: System. Switch to Light.')?.click();

    expect(cycle).toHaveBeenCalledOnce();
  });

  it('should switch the theme from the menu, which a phone uses instead of the button', async () => {
    render();
    const cycle = vi.spyOn(TestBed.inject(ThemeService), 'cycle');

    await pick('Theme: System');

    expect(cycle).toHaveBeenCalledOnce();
  });

  it('should hide Room settings and Add story from someone who does not moderate', async () => {
    render(false);

    byLabel('More')?.click();
    await fixture.whenStable();

    expect(byLabel('Room settings')).toBeNull();
    expect(header.querySelector('[role="menu"]')?.textContent).not.toContain('Add story');
  });
});
