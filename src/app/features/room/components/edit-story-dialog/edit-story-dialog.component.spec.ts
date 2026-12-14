import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Story } from '@shared/models/story.model';
import { aStory } from '../../testing/room-fixtures';
import { EditStoryDialogComponent } from './edit-story-dialog.component';

describe('EditStoryDialogComponent', () => {
  let fixture: ComponentFixture<EditStoryDialogComponent>;

  function render(story: Story | null): HTMLDialogElement {
    fixture = TestBed.createComponent(EditStoryDialogComponent);
    fixture.componentRef.setInput('story', story);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  }

  function field(dialog: HTMLDialogElement, id: string): HTMLInputElement {
    return dialog.querySelector<HTMLInputElement>(`#${id}`)!;
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('should stay closed when no story is being edited', () => {
    expect(render(null).hasAttribute('open')).toBe(false);
  });

  it('should fill in the story’s key, title and notes when it opens', () => {
    const dialog = render(aStory('s1', { description: 'Visa only' }));

    expect(dialog.hasAttribute('open')).toBe(true);
    expect(field(dialog, 'edit-story-key').value).toBe('PAY-214');
    expect(field(dialog, 'edit-story-name').value).toBe('Save cards');
    expect(dialog.querySelector('textarea')?.value).toBe('Visa only');
  });

  it('should warn against confidential text when a story is edited', () => {
    const dialog = render(aStory('s1'));

    expect(dialog.querySelector('#edit-story-caution')?.textContent).toContain('non-confidential');
    expect(field(dialog, 'edit-story-notes').getAttribute('aria-describedby')).toContain(
      'edit-story-caution',
    );
  });

  it('should send the edited story when Save changes is pressed', () => {
    const dialog = render(aStory('s1'));
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);

    type(field(dialog, 'edit-story-name'), 'Save cards for later');
    dialog.querySelector('form')?.dispatchEvent(new Event('submit'));

    expect(saved).toHaveBeenCalledWith({
      key: 'PAY-214',
      title: 'Save cards for later',
      description: '',
    });
  });

  it('should say what is wrong and send nothing when the key is blank or too long', () => {
    const dialog = render(aStory('s1'));
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);

    type(field(dialog, 'edit-story-key'), ' ');
    dialog.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    const blank = dialog.querySelector('#edit-story-key-error')?.textContent;
    type(field(dialog, 'edit-story-key'), 'X'.repeat(17));
    fixture.detectChanges();

    expect(saved).not.toHaveBeenCalled();
    expect(blank).toContain('Give it a key');
    expect(dialog.querySelector('#edit-story-key-error')?.textContent).toContain('16 characters');
  });

  it('should close without saving when Cancel is pressed', () => {
    const dialog = render(aStory('s1'));
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    [...dialog.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancel')?.click();

    expect(closed).toHaveBeenCalledTimes(1);
  });
});
