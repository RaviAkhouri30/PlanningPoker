import { testBackendProviders } from '@shared/testing/test-backend';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { aPerson, aRoom } from '../../testing/room-fixtures';
import { TimerPhase } from '../../models/timer-phase.enum';
import { RoomHeaderComponent } from './room-header.component';

describe('RoomHeaderComponent', () => {
  it('should show the room, presence, code and timer, and ask for the invite', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(RoomHeaderComponent);
    fixture.componentRef.setInput('room', aRoom());
    fixture.componentRef.setInput('me', aPerson('mod'));
    fixture.componentRef.setInput('onlineCount', 3);
    fixture.componentRef.setInput('timer', '01:05');
    const invite = vi.fn();
    fixture.componentInstance.invite.subscribe(invite);
    fixture.detectChanges();
    const header = fixture.nativeElement as HTMLElement;

    header.querySelector<HTMLButtonElement>('.btn')?.click();

    expect(header.textContent).toContain('Sprint 42');
    expect(header.textContent).toContain('3 online · code AAAA-AAAA');
    expect(header.querySelector('[role="timer"]')?.textContent).toContain('01:05');
    expect(header.querySelector('app-avatar')).not.toBeNull();
    expect(invite).toHaveBeenCalled();
    expect(header.textContent).not.toContain('Add story');
  });

  it('should ask to replay the tour when the tour button is pressed', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(RoomHeaderComponent);
    fixture.componentRef.setInput('room', aRoom());
    const tourStart = vi.fn();
    fixture.componentInstance.tourStart.subscribe(tourStart);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('[aria-label="Take the room tour"]')
      ?.click();

    expect(tourStart).toHaveBeenCalled();
  });

  it('should mark the countdown’s phase when time is running out', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(RoomHeaderComponent);
    fixture.componentRef.setInput('room', aRoom());
    fixture.componentRef.setInput('timerPhase', TimerPhase.Warning);
    fixture.detectChanges();

    const timer = (fixture.nativeElement as HTMLElement).querySelector('[role="timer"]');

    expect(timer?.getAttribute('data-phase')).toBe(TimerPhase.Warning);
  });

  it('should show "Add story" and ask for the story field when the viewer moderates', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(RoomHeaderComponent);
    fixture.componentRef.setInput('room', aRoom());
    fixture.componentRef.setInput('canAddStory', true);
    const addStory = vi.fn();
    fixture.componentInstance.addStory.subscribe(addStory);
    fixture.detectChanges();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      '.btn',
    );

    buttons[0]?.click();

    expect(buttons[0]?.textContent).toContain('Add story');
    expect(addStory).toHaveBeenCalled();
  });

  it('should link to My rooms when someone wants to switch rooms', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), testBackendProviders()] });
    const fixture = TestBed.createComponent(RoomHeaderComponent);
    fixture.componentRef.setInput('room', aRoom());

    fixture.detectChanges();

    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      'a[title="Switch to another room"]',
    );
    expect(link?.textContent.trim()).toBe('My rooms');
    expect(link?.getAttribute('href')).toBe('/rooms');
  });
});
