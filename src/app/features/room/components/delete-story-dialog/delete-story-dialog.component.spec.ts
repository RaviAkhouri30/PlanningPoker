import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Story } from '@shared/models/story.model';
import { aStory } from '../../testing/room-fixtures';
import { DeleteStoryDialogComponent } from './delete-story-dialog.component';

describe('DeleteStoryDialogComponent', () => {
  let fixture: ComponentFixture<DeleteStoryDialogComponent>;

  function render(story: Story | null): HTMLDialogElement {
    fixture = TestBed.createComponent(DeleteStoryDialogComponent);
    fixture.componentRef.setInput('story', story);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  }

  function button(dialog: HTMLDialogElement, label: string): HTMLButtonElement {
    return [...dialog.querySelectorAll('button')].find((b) => b.textContent.trim() === label)!;
  }

  it('should stay closed when no story is being deleted', () => {
    expect(render(null).hasAttribute('open')).toBe(false);
  });

  it('should name the story and warn that it cannot be undone when one is picked', () => {
    const dialog = render(aStory('s1'));

    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.querySelector('h2')?.textContent).toBe('Delete PAY-214?');
    expect(dialog.textContent).toContain('Save cards');
    expect(dialog.textContent).toContain("can't be undone");
  });

  it('should confirm when Delete story is pressed, and close when Keep it is', () => {
    const dialog = render(aStory('s1'));
    const events: string[] = [];
    fixture.componentInstance.confirmDelete.subscribe(() => events.push('delete'));
    fixture.componentInstance.closed.subscribe(() => events.push('closed'));

    button(dialog, 'Delete story').click();
    button(dialog, 'Keep it').click();

    expect(events).toEqual(['delete', 'closed']);
  });
});
