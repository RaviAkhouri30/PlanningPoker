import { TestBed } from '@angular/core/testing';
import { TEST_NOW } from '@shared/testing/test-backend';
import { type IRoomState } from '../../models/i-room-state';
import { type ISeatView } from '../../models/i-seat-view';
import { RoomView } from '../../models/room-view.builder';
import { aPerson, aRoom, aState } from '../../testing/room-fixtures';
import { SeatCardComponent } from './seat-card.component';

describe('SeatCardComponent', () => {
  function seatOf(state: IRoomState, uid: string): ISeatView {
    return RoomView.seats(state, TEST_NOW).find((seat) => seat.uid === uid)!;
  }

  function render(seat: ISeatView, revealed = false): HTMLElement {
    const fixture = TestBed.createComponent(SeatCardComponent);
    fixture.componentRef.setInput('seat', seat);
    fixture.componentRef.setInput('revealed', revealed);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should show thinking dots, hidden from screen readers, while a player has not voted', () => {
    const element = render(seatOf(aState(), 'maya'));

    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(element.getAttribute('data-slot')).toBe('thinking');
    expect(element.querySelectorAll('.card--thinking i')).toHaveLength(3);
  });

  it('should show your own card on its back before the flip', () => {
    const state = aState({
      uid: 'maya',
      myCard: '5',
      people: [aPerson('mod'), aPerson('maya', { votedRound: 1 })],
    });

    const element = render(seatOf(state, 'maya'));

    expect(element.querySelector('.card--back')?.classList).toContain('card--mine');
    expect(element.querySelector('.card--back')?.textContent.trim()).toBe('5');
    expect(element.querySelector('.flip--up')).toBeNull();
  });

  it('should turn the card face up with its tone after the flip', () => {
    const state = aState({
      room: aRoom({ revealed: true }),
      people: [
        aPerson('mod'),
        aPerson('maya', { votedRound: 1 }),
        aPerson('sam', { votedRound: 1 }),
      ],
      roundVotes: new Map([
        ['maya', '3'],
        ['sam', '8'],
      ]),
    });

    const element = render(seatOf(state, 'sam'), true);

    expect(element.querySelector('.flip--up .card--face')?.textContent.trim()).toBe('8');
    expect(element.getAttribute('data-tone')).toBe('high');
  });

  it('should show a cup for the break card', () => {
    const state = aState({
      room: aRoom({ revealed: true }),
      people: [aPerson('mod'), aPerson('maya', { votedRound: 1 })],
      roundVotes: new Map([['maya', 'break']]),
    });

    const element = render(seatOf(state, 'maya'), true);

    expect(element.querySelector('.card--face app-icon')).not.toBeNull();
  });

  it('should leave an empty spot for someone who did not vote before the flip', () => {
    const state = aState({ room: aRoom({ revealed: true }) });

    const element = render(seatOf(state, 'maya'), true);

    expect(element.querySelector('.card--none')).not.toBeNull();
  });
});
