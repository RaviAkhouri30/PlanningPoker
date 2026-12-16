import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type StoreFields } from '@core/interfaces/i-realtime-store';
import { DeckType } from '@shared/enums/deck-type.enum';
import { aRoom } from '../../testing/room-fixtures';
import { RoomSettingsComponent } from './room-settings.component';

describe('RoomSettingsComponent', () => {
  let fixture: ComponentFixture<RoomSettingsComponent>;
  let element: HTMLElement;
  let calls: unknown[];

  function render(room: StoreFields = {}, voting = false): void {
    fixture = TestBed.createComponent(RoomSettingsComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('room', aRoom(room));
    fixture.componentRef.setInput('voting', voting);
    calls = [];
    const component = fixture.componentInstance;
    component.closed.subscribe(() => calls.push('closed'));
    component.deckPick.subscribe((deck) => calls.push(deck));
    component.autoRevealToggle.subscribe(() => calls.push('auto'));
    component.autoStartToggle.subscribe(() => calls.push('start'));
    component.changeAfterFlipToggle.subscribe(() => calls.push('change'));
    component.votingToggle.subscribe(() => calls.push('voting'));
    component.timerChange.subscribe((seconds) => calls.push(seconds));
    component.lockToggle.subscribe(() => calls.push('lock'));
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  }

  const control = (label: string): HTMLButtonElement | null =>
    element.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);

  it('should open as a sheet named Room settings', () => {
    render();

    expect(element.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    expect(element.querySelector('h2')?.textContent).toBe('Room settings');
  });

  it('should mark the current deck and emit the one picked', () => {
    render();

    element.querySelectorAll<HTMLButtonElement>('.deck')[2]?.click();

    expect(element.querySelector('.deck--on')?.textContent).toContain('Modified Fibonacci');
    expect(calls).toEqual([DeckType.TShirt]);
  });

  it('should show each switch as the room has it and emit its toggle', () => {
    render(
      { autoReveal: true, autoStartNext: false, changeAfterFlip: true, lockOnTimeUp: false },
      true,
    );
    const labels = [
      'I vote too',
      'Flip when everyone has voted',
      'Start the next story by itself',
      'Allow changing votes after the flip',
      'Lock voting at time up',
    ];

    const checked = labels.map((label) => control(label)?.getAttribute('aria-checked'));
    labels.forEach((label) => control(label)?.click());

    expect(checked).toEqual(['true', 'true', 'false', 'true', 'false']);
    expect(calls).toEqual(['voting', 'auto', 'start', 'change', 'lock']);
  });

  it('should ask for a round a step shorter or longer when the stepper is pressed', () => {
    render({ timerSeconds: 90 });

    control('30 seconds shorter')?.click();
    control('30 seconds longer')?.click();

    expect(calls).toEqual([60, 120]);
    expect(element.querySelector('.stepper__value')?.textContent).toContain('01:30');
  });

  it('should disable the stepper at its limits when the round is shortest or longest', () => {
    render({ timerSeconds: 30 });
    expect(control('30 seconds shorter')?.disabled).toBe(true);
    expect(control('30 seconds longer')?.disabled).toBe(false);

    fixture.componentRef.setInput('room', aRoom({ timerSeconds: 600 }));
    fixture.detectChanges();

    expect(control('30 seconds longer')?.disabled).toBe(true);
  });

  it('should pass on the close', () => {
    render();

    control('Close')?.click();

    expect(calls).toEqual(['closed']);
  });
});
