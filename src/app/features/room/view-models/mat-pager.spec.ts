import { type WritableSignal, computed, signal } from '@angular/core';
import { type Subscription } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { type IRoomState } from '../models/i-room-state';
import { MatPage } from '../models/mat-page.enum';
import { CARD_LANDING_MS } from '../models/room-messages.constants';
import { RoomView } from '../models/room-view.builder';
import { aRoom, aState } from '../testing/room-fixtures';
import { MatPager } from './mat-pager';

describe('MatPager', () => {
  let view: WritableSignal<IRoomState>;
  let isVoting: WritableSignal<boolean>;
  let following: Subscription | undefined;

  afterEach(() => {
    following?.unsubscribe();
    following = undefined;
    vi.useRealTimers();
  });

  /** Subscribes to the pager's moves, as the view model does. */
  function follow(pager: MatPager): void {
    following = pager.follow().subscribe();
    TestBed.tick();
  }

  /** A new state, with the effects behind the moves flushed. */
  function update(state: IRoomState): void {
    view.set(state);
    TestBed.tick();
  }

  function create(state: IRoomState): MatPager {
    view = signal(state);
    isVoting = signal(true);
    return TestBed.runInInjectionContext(
      () =>
        new MatPager({
          view,
          tablePhase: computed(() => RoomView.phase(view())),
          isVoting,
        }),
    );
  }

  const voting = (change: Partial<IRoomState> = {}): IRoomState =>
    aState({ room: aRoom({ revealed: false }), ...change });

  it('should open a round on the cards for a voter who has not voted yet', () => {
    const pager = create(voting());

    expect(pager.pages()).toEqual([MatPage.Round, MatPage.Cards]);
    expect(pager.page()).toBe(MatPage.Cards);
  });

  it('should move to the round once the first card has landed, and stay put while it changes', () => {
    vi.useFakeTimers();
    const pager = create(voting());
    follow(pager);
    expect(pager.page()).toBe(MatPage.Cards);

    update(voting({ myCard: '5' }));
    expect(pager.page()).toBe(MatPage.Cards);
    vi.advanceTimersByTime(CARD_LANDING_MS);
    expect(pager.page()).toBe(MatPage.Round);
    pager.show(MatPage.Cards);
    update(voting({ myCard: '8' }));
    vi.advanceTimersByTime(CARD_LANDING_MS);

    expect(pager.page()).toBe(MatPage.Cards);
  });

  it('should open the results when the cards flip while a first card is landing', () => {
    vi.useFakeTimers();
    const pager = create(voting());
    follow(pager);

    update(voting({ myCard: '5' }));
    update(voting({ room: aRoom({ revealed: true, changeAfterFlip: true }), myCard: '5' }));
    vi.advanceTimersByTime(CARD_LANDING_MS);

    expect(pager.page()).toBe(MatPage.Round);
  });

  it('should go back to the cards when the vote is taken back', () => {
    const pager = create(voting({ myCard: '5' }));
    follow(pager);

    update(voting());

    expect(pager.page()).toBe(MatPage.Cards);
  });

  it('should offer only the round to someone who does not vote', () => {
    const pager = create(voting());

    isVoting.set(false);

    expect(pager.pages()).toEqual([MatPage.Round]);
    expect(pager.page()).toBe(MatPage.Round);
  });

  it('should open the results after the flip, with the cards only when they may still change', () => {
    const pager = create(voting({ myCard: '5' }));

    view.set(voting({ room: aRoom({ revealed: true }), myCard: '5' }));
    expect(pager.pages()).toEqual([MatPage.Round]);
    view.set(voting({ room: aRoom({ revealed: true, changeAfterFlip: true }), myCard: '5' }));

    expect(pager.pages()).toEqual([MatPage.Round, MatPage.Cards]);
    expect(pager.page()).toBe(MatPage.Round);
  });
});
