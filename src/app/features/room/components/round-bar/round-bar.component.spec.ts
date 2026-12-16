import { TestBed } from '@angular/core/testing';
import { type Story } from '@shared/models/story.model';
import { TablePhase } from '../../models/table-phase.enum';
import { aStory } from '../../testing/room-fixtures';
import { RoundBarComponent } from './round-bar.component';

describe('RoundBarComponent', () => {
  const stories: readonly Story[] = [aStory('s1'), aStory('s2', { key: 'PAY-215', rounds: 1 })];

  function render(story: Story, phase: TablePhase): HTMLElement {
    const fixture = TestBed.createComponent(RoundBarComponent);
    fixture.componentRef.setInput('story', story);
    fixture.componentRef.setInput('stories', stories);
    fixture.componentRef.setInput('phase', phase);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const states = (element: HTMLElement): (string | null)[] =>
    [...element.querySelectorAll('.steps__step')].map((step) => step.getAttribute('data-state'));

  it('should title the story and place it, the vote step current while voting', () => {
    const element = render(stories[1]!, TablePhase.Voting);

    expect(element.querySelector('h1#story-title')?.textContent).toBe('Save cards');
    expect(element.querySelector('.key')?.textContent).toBe('PAY-215');
    expect(element.querySelector('.bar__meta')?.textContent).toContain('Story 2 of 2');
    expect(element.querySelector('.bar__meta')?.textContent).toContain('Round 2');
    expect(states(element)).toEqual(['now', 'next', 'next']);
    expect(element.querySelector('[aria-current="step"]')?.textContent.trim()).toBe('Vote');
  });

  it('should keep the round number and mark the reveal current after the flip', () => {
    const element = render(stories[1]!, TablePhase.Revealed);

    expect(element.querySelector('.bar__meta')?.textContent).toContain('Round 1');
    expect(states(element)).toEqual(['done', 'now', 'next']);
  });

  it('should call a story up next before voting starts', () => {
    const element = render(stories[0]!, TablePhase.Idle);

    expect(element.querySelector('.bar__meta')?.textContent).toContain('up next');
    expect(states(element)).toEqual(['next', 'next', 'next']);
  });
});
