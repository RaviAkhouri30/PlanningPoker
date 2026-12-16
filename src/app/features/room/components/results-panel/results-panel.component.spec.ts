import { TestBed } from '@angular/core/testing';
import { type VotingStats } from '@shared/models/voting-stats.model';
import { statsOf } from '../../testing/stats-fixtures';
import { ResultsPanelComponent } from './results-panel.component';

describe('ResultsPanelComponent', () => {
  function render(stats: VotingStats, inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(ResultsPanelComponent);
    fixture.componentRef.setInput('stats', stats);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  const text = (element: HTMLElement, selector: string): string[] =>
    [...element.querySelectorAll(selector)].map((node) => node.textContent.trim());

  it('should pile the votes by card with their tags and counts', () => {
    const { element } = render(statsOf(['3', '5', '5', '8']));

    expect(text(element, '.pile__card')).toEqual(['Card 3', 'Card 5', 'Card 8']);
    expect(text(element, '.pile__tag')).toEqual(['Low', 'Median', 'High']);
    expect(text(element, '.pile__count')).toEqual(['1 vote', '2 votes', '1 vote']);
  });

  it('should show the average, median, range and agreement around the piles', () => {
    const { element } = render(statsOf(['3', '5', '5', '8']));

    expect(text(element, '.stats dd')).toEqual(['5.3', '5', '3–8', '50%']);
  });

  it('should show the single card as the range when everyone agrees', () => {
    const { element } = render(statsOf(['5', '5']));

    expect(text(element, '.stats--end dd').at(0)).toBe('5');
    expect(element.querySelector('app-confetti-burst')).not.toBeNull();
  });

  it('should say the verdict in plain words with its tone', () => {
    const { element } = render(statsOf(['5', '8']));
    const verdict = element.querySelector('.verdict');

    expect(verdict?.getAttribute('data-tone')).toBe('talk');
    expect(verdict?.textContent.trim()).toBe('Close: 5 and 8 are one step apart');
    expect(element.querySelector('app-confetti-burst')).toBeNull();
  });

  it('should pass the moderator settle row its accept and vote-again choices', () => {
    const { fixture, element } = render(statsOf(['3', '5', '5', '8']), { isModerator: true });
    const accepted: string[] = [];
    let again = 0;
    fixture.componentInstance.accept.subscribe((value) => accepted.push(value));
    fixture.componentInstance.voteAgain.subscribe(() => (again += 1));

    element.querySelector<HTMLFormElement>('form.settle')!.dispatchEvent(new Event('submit'));
    element.querySelector<HTMLButtonElement>('.settle__again')!.click();

    expect(accepted).toEqual(['5']);
    expect(again).toBe(1);
    expect(element.querySelector('.settling')).toBeNull();
  });

  it('should tell a player who is settling the estimate', () => {
    const { element } = render(statsOf(['5', '8']), { moderatorName: 'Ravi' });

    expect(element.querySelector('app-settle-estimate')).toBeNull();
    expect(element.querySelector('.settling')?.textContent).toBe('Ravi is settling the estimate.');
  });

  it('should say a card still counts when votes may change until the estimate is settled', () => {
    const { element } = render(statsOf(['5', '8']), { changeAfterFlip: true });

    expect(element.querySelector('.settling')?.textContent).toBe(
      'The moderator is settling the estimate. Your card counts until then.',
    );
  });
});
