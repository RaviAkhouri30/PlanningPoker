import { type WritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Subscription } from 'rxjs';
import { type IRoomState } from '../models/i-room-state';
import { CELEBRATION_MS } from '../models/room-messages.constants';
import { aState, aStory } from '../testing/room-fixtures';
import { SettleCelebration } from './settle-celebration';

describe('SettleCelebration', () => {
  let view: WritableSignal<IRoomState>;
  let celebration: SettleCelebration;
  let following: Subscription;

  const open = aStory('s1', { title: 'Save cards' });
  const settled = (estimate: string): IRoomState =>
    aState({ stories: [aStory('s1', { title: 'Save cards', estimate })] });

  beforeEach(() => {
    vi.useFakeTimers();
    view = signal(aState({ stories: [open] }));
    celebration = TestBed.runInInjectionContext(() => new SettleCelebration({ view }));
    following = celebration.follow().subscribe();
    TestBed.tick();
  });

  afterEach(() => {
    following.unsubscribe();
    vi.useRealTimers();
  });

  function update(state: IRoomState): void {
    view.set(state);
    TestBed.tick();
  }

  it('should celebrate a story given its estimate, then carry on when the moment passes', () => {
    update(settled('5'));
    expect(celebration.settled()).toEqual({ title: 'Save cards', estimate: '5' });

    vi.advanceTimersByTime(CELEBRATION_MS);

    expect(celebration.settled()).toBeNull();
  });

  it('should not celebrate a story that arrives already estimated', () => {
    update(aState({ stories: [open, aStory('s9', { estimate: '8' })] }));

    expect(celebration.settled()).toBeNull();
  });

  it('should not celebrate an estimate changed by hand on a settled story', () => {
    update(settled('5'));
    vi.advanceTimersByTime(CELEBRATION_MS);

    update(settled('8'));

    expect(celebration.settled()).toBeNull();
  });
});
