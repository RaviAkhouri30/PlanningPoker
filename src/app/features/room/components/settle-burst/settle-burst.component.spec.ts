import { TestBed } from '@angular/core/testing';
import { SettleBurstComponent } from './settle-burst.component';

describe('SettleBurstComponent', () => {
  function render(estimate = '5'): HTMLElement {
    const fixture = TestBed.createComponent(SettleBurstComponent);
    fixture.componentRef.setInput('estimate', estimate);
    fixture.componentRef.setInput('title', 'Save cards for later');
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should announce the estimate and the story it settles when shown', () => {
    const element = render();

    expect(element.getAttribute('role')).toBe('status');
    expect(element.textContent).toContain('Settled at 5');
    expect(element.textContent).toContain('Save cards for later');
  });

  it('should stamp the estimate as a decorative card with a burst of sparks', () => {
    const card = render().querySelector('.burst__card');

    expect(card?.getAttribute('aria-hidden')).toBe('true');
    expect(card?.querySelectorAll('app-sparkles .spark')).toHaveLength(24);
  });

  it.each([
    ['13', 'short'],
    ['12345', 'medium'],
    ['12345678', 'long'],
  ])('should size the card for %s as %s so it never overflows', (estimate, size) => {
    const card = render(estimate).querySelector('.burst__card');

    expect(card?.getAttribute('data-size')).toBe(size);
  });
});
