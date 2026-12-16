import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { StoryStatus } from '@shared/enums/story-status.enum';
import { type IStoryRow, storyRows } from '../../models/story-row';
import { aStory } from '../../testing/room-fixtures';
import { StoryRowComponent } from './story-row.component';

describe('StoryRowComponent', () => {
  let fixture: ComponentFixture<StoryRowComponent>;
  let host: HTMLElement;
  let events: string[];

  function render(row: IStoryRow, isModerator = true): void {
    fixture = TestBed.createComponent(StoryRowComponent);
    fixture.componentRef.setInput('row', row);
    fixture.componentRef.setInput('isModerator', isModerator);
    fixture.componentRef.setInput('revealed', false);
    events = [];
    const component = fixture.componentInstance;
    component.storyPick.subscribe(() => events.push('pick'));
    component.storyEdit.subscribe(() => events.push('edit'));
    component.storyDelete.subscribe(() => events.push('delete'));
    component.statusPick.subscribe((status) => events.push(status));
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
  }

  afterEach(() => {
    host.remove();
  });

  const rowOf = (
    id: string,
    change: Record<string, unknown> = {},
    activeId: string | null = null,
  ): IStoryRow => storyRows([aStory(id, change)], activeId)[0]!;

  async function pickFromMenu(label: string): Promise<void> {
    host.querySelector<HTMLButtonElement>('.menu-trigger')?.click();
    await fixture.whenStable();
    [...host.querySelectorAll<HTMLElement>('[role^="menuitem"]')]
      .find((item) => item.textContent.trim() === label)
      ?.click();
  }

  it('should mark the story being voted on with its round and no Vote button', () => {
    render(rowOf('s1', { rounds: 1 }, 's1'));

    expect(host.getAttribute('aria-current')).toBe('true');
    expect(host.classList).toContain('story-row--now');
    expect(host.textContent).toContain('Round 2');
    expect(host.querySelector('.story-row__pick')).toBeNull();
  });

  it('should show the estimate and offer Re-estimate when the story is settled', () => {
    render(rowOf('s1', { status: 'done', estimate: '5' }));

    expect(host.querySelector('.story-row__estimate')?.textContent).toBe('5');
    expect(host.querySelector('.story-row__pick')?.getAttribute('aria-label')).toBe(
      'Re-estimate: Save cards',
    );
  });

  it('should show neither the round nor an estimate when the story is open', () => {
    render(rowOf('s1'));

    expect(host.querySelector('.story-row__meta')?.textContent.trim()).toBe('To estimate');
  });

  it('should emit a pick when Vote is pressed', () => {
    render(rowOf('s1'));

    host.querySelector<HTMLButtonElement>('.story-row__pick')?.click();

    expect(events).toEqual(['pick']);
  });

  it('should name the menu after the story', () => {
    render(rowOf('s1'));

    expect(host.querySelector('.menu-trigger')?.getAttribute('aria-label')).toBe(
      'Story actions: Save cards',
    );
  });

  it.each([
    ['Edit story', 'edit'],
    ['Delete story', 'delete'],
    ['Blocked', StoryStatus.Blocked],
  ])('should emit %s when it is picked from the menu', async (label, event) => {
    render(rowOf('s1'));

    await pickFromMenu(label);

    expect(events).toEqual([event]);
  });

  it('should hide Vote and the menu when the viewer is not the moderator', () => {
    render(rowOf('s1'), false);

    expect(host.querySelector('.story-row__actions')).toBeNull();
  });
});
