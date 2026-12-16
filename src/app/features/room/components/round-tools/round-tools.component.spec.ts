import { TestBed } from '@angular/core/testing';
import { RoundToolsComponent } from './round-tools.component';

describe('RoundToolsComponent', () => {
  function render(hasStory: boolean, timeUp = false) {
    const fixture = TestBed.createComponent(RoundToolsComponent);
    fixture.componentRef.setInput('hasStory', hasStory);
    fixture.componentRef.setInput('timeUp', timeUp);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const named = (name: string): HTMLButtonElement | undefined =>
      [...element.querySelectorAll<HTMLButtonElement>('button')].find(
        (button) => button.textContent.trim() === name,
      );
    return { fixture, named };
  }

  it('should send each round tool when there is a story', () => {
    const { fixture, named } = render(true);
    const sent: string[] = [];
    const tools = fixture.componentInstance;
    tools.voteAgain.subscribe(() => sent.push('again'));
    tools.resetTimer.subscribe(() => sent.push('timer'));
    tools.skip.subscribe(() => sent.push('skip'));
    tools.stopVoting.subscribe(() => sent.push('stop'));

    for (const name of ['Clear votes', 'Reset timer', 'Skip story', 'Stop voting']) {
      named(name)!.click();
    }

    expect(sent).toEqual(['again', 'timer', 'skip', 'stop']);
  });

  it('should offer only Reset timer, named for a tooltip too, without a story', () => {
    const { named } = render(false);

    expect(named('Reset timer')?.title).toBe('Reset timer');
    expect(named('Clear votes')).toBeUndefined();
    expect(named('Skip story')).toBeUndefined();
    expect(named('Stop voting')).toBeUndefined();
  });

  it('should draw attention to Reset timer when time is up', () => {
    const { named } = render(true, true);

    expect(named('Reset timer')?.classList).toContain('tools__btn--alert');
  });
});
