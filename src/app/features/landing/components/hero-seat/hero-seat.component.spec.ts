import { TestBed } from '@angular/core/testing';
import { STAGE_BOTTOM, STAGE_TOP } from '../../models/hero-stage.constants';
import { HeroSeatComponent } from './hero-seat.component';

describe('HeroSeatComponent', () => {
  function render(seat = STAGE_TOP[0]!, bottom = false): HTMLElement {
    const fixture = TestBed.createComponent(HeroSeatComponent);
    fixture.componentRef.setInput('seat', seat);
    fixture.componentRef.setInput('bottom', bottom);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should show the name and the card played, toned, when the seat is a player', () => {
    const host = render();

    expect(host.querySelector('.name')?.textContent).toBe('Mira');
    expect(host.querySelector('.card')?.getAttribute('data-tone')).toBe('median');
    expect(host.querySelector('.card__front')?.textContent).toBe('5');
    expect(host.querySelector('.note')).toBeNull();
  });

  it('should show the puck and "Hosting" instead of a card when the seat is the host', () => {
    const host = render(STAGE_BOTTOM[1], true);

    expect(host.querySelector('.card')).toBeNull();
    expect(host.querySelector('.puck')).not.toBeNull();
    expect(host.querySelector('.note')?.textContent).toBe('Hosting');
    expect(host.classList).toContain('seat--bottom');
  });
});
