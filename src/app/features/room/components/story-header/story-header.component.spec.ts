import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { aStory } from '../../testing/room-fixtures';
import { StoryHeaderComponent } from './story-header.component';

describe('StoryHeaderComponent', () => {
  let fixture: ComponentFixture<StoryHeaderComponent>;

  function render(
    stories = [aStory('s1', { status: 'done' }), aStory('s2', { description: 'Why it matters' })],
    inputs: Record<string, unknown> = {},
  ): HTMLElement {
    fixture = TestBed.createComponent(StoryHeaderComponent);
    fixture.componentRef.setInput('story', stories[1] ?? stories[0]);
    fixture.componentRef.setInput('stories', stories);
    fixture.componentRef.setInput('deckLabel', 'Fibonacci');
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should show the story, its place and the session progress', () => {
    const header = render();

    expect(header.textContent).toContain('Story 2 of 2');
    expect(header.textContent).toContain('Why it matters');
    expect(header.textContent).toContain('1/2');
    expect(header.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('50');
  });

  it('should show no progress and no description for a lone new story', () => {
    const header = render([aStory('s1')]);

    expect(header.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('0');
    expect(header.querySelector('.story__text')).toBeNull();
  });

  it('should offer the moderator Start voting while the story is up next', () => {
    const header = render(undefined, { canControl: true });
    const started = vi.fn();
    fixture.componentInstance.startVoting.subscribe(started);

    header.querySelector<HTMLButtonElement>('.story__vote')?.click();

    expect(header.querySelector('.story__now')?.textContent).toBe('Up next');
    expect(header.querySelector('.story__vote')?.textContent).toContain('Start voting');
    expect(started).toHaveBeenCalledTimes(1);
  });

  it('should turn the button into Stop voting while a round runs', () => {
    const header = render(undefined, { canControl: true, voting: true });
    const stopped = vi.fn();
    fixture.componentInstance.stopVoting.subscribe(stopped);

    header.querySelector<HTMLButtonElement>('.story__vote')?.click();

    expect(header.querySelector('.story__now')?.textContent).toBe('Now estimating');
    expect(header.querySelector('.story__vote')?.textContent).toContain('Stop voting');
    expect(stopped).toHaveBeenCalledTimes(1);
  });

  it('should tell others to wait while the story is up next, and say nothing while voting', () => {
    const waiting = render().querySelector('.story__waiting')?.textContent;
    const voting = render(undefined, { voting: true });

    expect(waiting).toBe('Waiting for the moderator to start voting');
    expect(voting.querySelector('.story__waiting')).toBeNull();
    expect(voting.querySelector('.story__vote')).toBeNull();
  });
});
