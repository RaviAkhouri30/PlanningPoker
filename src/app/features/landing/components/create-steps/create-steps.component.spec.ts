import { TestBed } from '@angular/core/testing';
import { CreateStep } from '../../models/create-step.enum';
import { CreateStepsComponent } from './create-steps.component';

describe('CreateStepsComponent', () => {
  function render(step: CreateStep): HTMLElement {
    const fixture = TestBed.createComponent(CreateStepsComponent);
    fixture.componentRef.setInput('step', step);
    fixture.componentRef.setInput('roomName', 'Sprint 42');
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should tick the steps done and say the one under way to screen readers', () => {
    const element = render(CreateStep.Setup);
    const rows = [...element.querySelectorAll('.steps__row')];

    expect(rows.map((row) => row.getAttribute('data-state'))).toEqual(['done', 'now', 'next']);
    expect(rows.at(0)?.querySelector('app-icon')).not.toBeNull();
    expect(element.querySelector('[role="status"]')?.textContent).toBe('Setting up Sprint 42…');
    expect(element.querySelector('.steps')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('should say the room is opening on the last step', () => {
    expect(render(CreateStep.Open).querySelector('[role="status"]')?.textContent).toBe(
      'Opening the room…',
    );
  });
});
