import { TestBed } from '@angular/core/testing';
import { ROOM_MESSAGES } from '../../models/room-messages.constants';
import { RoundStatusComponent } from './round-status.component';

describe('RoundStatusComponent', () => {
  function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(RoundStatusComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('should count the votes, fill the ring and name who is still thinking', () => {
    const { element } = render({ votedCount: 2, playerCount: 4, waitingFor: 'Waiting for Sam' });

    expect(element.querySelector('.count__line')?.textContent.trim()).toBe('2 of 4 voted');
    expect(element.querySelector('.count__fill')?.getAttribute('stroke-dashoffset')).toBe('81.7');
    expect(element.querySelector('.count__detail')?.textContent).toBe('Waiting for Sam');
    expect(element.querySelectorAll('.pot__card')).toHaveLength(2);
    expect(element.querySelector('button')).toBeNull();
  });

  it('should keep one empty slot in the pot and a full-length ring before any vote', () => {
    const { element } = render({ votedCount: 0, playerCount: 0 });

    expect(element.querySelector('.pot__card--slot')).not.toBeNull();
    expect(element.querySelector('.count__fill')?.getAttribute('stroke-dashoffset')).toBe('163.4');
  });

  it('should say everyone has voted when the last card is in', () => {
    const { element } = render({ votedCount: 3, playerCount: 3, waitingFor: 'x' });

    expect(element.querySelector('.count__detail')?.textContent).toBe(ROOM_MESSAGES.everyone);
  });

  it('should tell the moderator how the flip happens and let them reveal', () => {
    const { fixture, element } = render({ votedCount: 1, playerCount: 3, isModerator: true });
    let reveals = 0;
    fixture.componentInstance.reveal.subscribe(() => (reveals += 1));

    element.querySelector('button')!.click();

    expect(element.querySelector('.count__hint')?.textContent).toBe(ROOM_MESSAGES.autoOn);
    expect(reveals).toBe(1);
  });

  it('should tell the moderator to flip themselves when auto-reveal is off', () => {
    const { element } = render({ isModerator: true, autoReveal: false });

    expect(element.querySelector('.count__hint')?.textContent).toBe(ROOM_MESSAGES.autoOff);
    expect(element.querySelector('button')?.disabled).toBe(true);
  });
});
