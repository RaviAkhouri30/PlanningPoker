import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TEST_NOW } from '@shared/testing/test-backend';
import { RoomView } from '../../models/room-view.builder';
import { type ISeatRows, seatRows } from '../../models/seat-layout';
import { TablePhase } from '../../models/table-phase.enum';
import { aPerson, aState } from '../../testing/room-fixtures';
import { RoomTableComponent } from './room-table.component';

@Component({
  selector: 'app-host',
  imports: [RoomTableComponent],
  template: `<app-room-table [rows]="rows()" [phase]="phase()" (invite)="invites = invites + 1"
    ><p class="inside">On the mat</p></app-room-table
  >`,
})
class HostComponent {
  public readonly rows = input.required<ISeatRows>();
  public readonly phase = input(TablePhase.Voting);
  public invites = 0;
}

describe('RoomTableComponent', () => {
  function render(people: number, phase: TablePhase) {
    const state = aState({
      people: [
        aPerson('mod', { role: 'spectator' }),
        ...Array.from({ length: people }, (_, index) => aPerson(`p${String(index)}`)),
      ],
    });
    const seats = RoomView.seats(state, TEST_NOW).filter((seat) => seat.isPlayer || seat.isHost);
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentRef.setInput('rows', seatRows(seats));
    fixture.componentRef.setInput('phase', phase);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('should seat the people in two rows around the mat and project its content', () => {
    const { element } = render(4, TablePhase.Voting);

    expect(element.querySelector('app-room-table')?.getAttribute('data-phase')).toBe('voting');
    expect(element.querySelectorAll('app-table-seat')).toHaveLength(5);
    expect(element.querySelector('.mat .inside')?.textContent).toBe('On the mat');
    expect(element.querySelector('.chair')).toBeNull();
  });

  it('should set out Invite chairs at an empty table and ask to invite from them', () => {
    const { fixture, element } = render(0, TablePhase.Empty);
    const chairs = element.querySelectorAll<HTMLButtonElement>('.chair__button');

    chairs.item(0).click();

    expect(chairs).toHaveLength(5);
    expect(chairs.item(0).getAttribute('aria-label')).toBe('Invite a teammate');
    expect(fixture.componentInstance.invites).toBe(1);
  });

  it('should show the people who do not fit as "+N more"', () => {
    const { element } = render(12, TablePhase.Voting);

    expect(element.querySelector('.more__ring')?.textContent).toBe('+4');
  });

  it('should tell the seats the cards are up after the flip', () => {
    const { element } = render(2, TablePhase.Revealed);

    expect(element.querySelector('app-room-table')?.getAttribute('data-phase')).toBe('revealed');
  });
});
