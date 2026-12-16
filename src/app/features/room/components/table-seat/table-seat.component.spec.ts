import { TestBed } from '@angular/core/testing';
import { ScoreBand } from '@shared/enums/score-band.enum';
import { CardTone } from '../../models/card-tone.enum';
import { type ISeatView, SeatSlot } from '../../models/i-seat-view';
import { TableSeatComponent } from './table-seat.component';

describe('TableSeatComponent', () => {
  const seat: ISeatView = {
    uid: 'maya',
    shortName: 'Maya',
    seatName: 'Maya',
    fullName: 'Maya Chen',
    colour: 1,
    avatar: null,
    isMe: false,
    isPlayer: true,
    roleLabel: 'Player',
    online: true,
    slot: SeatSlot.Card,
    card: null,
    band: ScoreBand.None,
    tone: CardTone.Plain,
    isHost: false,
    ownCard: null,
    status: 'Voted',
    flipDelay: 0,
  };

  function render(change: Partial<ISeatView> = {}, revealed = false, bottom = false): HTMLElement {
    const fixture = TestBed.createComponent(TableSeatComponent);
    fixture.componentRef.setInput('seat', { ...seat, ...change });
    fixture.componentRef.setInput('revealed', revealed);
    fixture.componentRef.setInput('bottom', bottom);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const state = (element: HTMLElement): string | undefined =>
    element.querySelector('.seat__state')?.textContent.trim();

  it('should show the name, "Voted" and a face-down card when the player has voted', () => {
    const element = render();

    expect(element.querySelector('.seat__name')?.textContent).toBe('Maya');
    expect(state(element)).toBe('Voted');
    expect(element.classList).toContain('seat--voted');
    expect(element.querySelector('app-seat-card')).not.toBeNull();
  });

  it('should say "Thinking" while the player chooses', () => {
    expect(state(render({ slot: SeatSlot.Thinking }))).toBe('Thinking');
  });

  it('should keep an empty state line when there is nothing to say', () => {
    const element = render({ slot: SeatSlot.Empty });

    expect(element.querySelector('.seat__state')?.textContent).toBe(' ');
  });

  it('should show the host marker and "Hosting" instead of a card for the host', () => {
    const element = render({ isHost: true, isPlayer: false });

    expect(state(element)).toBe('Hosting');
    expect(element.querySelector('.seat__puck')).not.toBeNull();
    expect(element.querySelector('app-seat-card')).toBeNull();
  });

  it.each([
    [CardTone.Low, 'Lowest'],
    [CardTone.High, 'Highest'],
  ])('should label a %s card after the flip', (tone, label) => {
    expect(state(render({ card: '3', tone }, true))).toBe(label);
  });

  it('should say nothing under a plain card after the flip', () => {
    const element = render({ card: '5', tone: CardTone.Median }, true);

    expect(element.querySelector('.seat__state')?.textContent).toBe('\u00a0');
  });

  it('should mark a seat in the bottom row and an away player', () => {
    const element = render({ online: false }, false, true);

    expect(element.classList).toContain('seat--bottom');
    expect(element.classList).toContain('seat--away');
  });

  it('should keep the full status for screen readers', () => {
    expect(render().querySelector('.visually-hidden')?.textContent).toContain('Voted');
  });

  it('should tell screen readers who hosts, after a comma, when the seat is the host', () => {
    const element = render({ isHost: true, isPlayer: false, status: 'Watching' });

    expect(element.querySelector('.visually-hidden')?.textContent).toBe(
      'Maya Chen, Hosting, Watching',
    );
  });
});
