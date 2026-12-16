import { TestBed } from '@angular/core/testing';
import { TEST_NOW } from '@shared/testing/test-backend';
import { type IRoomState } from '../../models/i-room-state';
import { RoomView } from '../../models/room-view.builder';
import { aPerson, aRoom, aState } from '../../testing/room-fixtures';
import { PeopleListComponent } from './people-list.component';

describe('PeopleListComponent', () => {
  function render(state: IRoomState): HTMLElement {
    const fixture = TestBed.createComponent(PeopleListComponent);
    fixture.componentRef.setInput('seats', RoomView.seats(state, TEST_NOW));
    fixture.componentRef.setInput('moderatorUid', 'mod');
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should list everyone with the moderator tag, who voted and who is away', () => {
    const element = render(
      aState({
        people: [
          aPerson('mod', { displayName: 'Alex Kim', votedRound: 1 }),
          aPerson('maya', { lastSeenAt: 0 }),
          aPerson('sam', { role: 'spectator' }),
        ],
      }),
    );

    expect(element.textContent).toContain('Alex Kim (you)');
    expect(element.querySelectorAll('.person__tag')).toHaveLength(1);
    expect(element.querySelector('.person__status--voted app-icon')).not.toBeNull();
    expect(element.querySelector('.person--away')?.textContent).toContain('away');
    // A spectator has no vote status.
    expect(element.querySelectorAll('.person__status')).toHaveLength(2);
  });

  it('should show the cards after the flip, the lowest and highest in amber', () => {
    const element = render(
      aState({
        room: aRoom({ revealed: true }),
        people: [
          aPerson('mod', { votedRound: 1 }),
          aPerson('maya', { votedRound: 1 }),
          aPerson('sam', { votedRound: 1 }),
        ],
        roundVotes: new Map([
          ['mod', '3'],
          ['maya', '5'],
          ['sam', '8'],
        ]),
      }),
    );
    const cards = [...element.querySelectorAll('.person__card')];

    expect(cards.map((card) => card.textContent.replace('Voted', '').trim())).toEqual([
      '3',
      '5',
      '8',
    ]);
    expect(cards.map((card) => card.classList.contains('person__card--outlier'))).toEqual([
      true,
      false,
      true,
    ]);
  });
});
