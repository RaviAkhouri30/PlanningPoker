import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Story } from '@shared/models/story.model';
import { StoryTab } from '../../models/i-room-state';
import { ROOM_MESSAGES } from '../../models/room-messages.constants';
import { aStory } from '../../testing/room-fixtures';
import { StoriesListComponent } from './stories-list.component';

describe('StoriesListComponent', () => {
  let fixture: ComponentFixture<StoriesListComponent>;
  let host: HTMLElement;
  let events: unknown[];
  const stories = [aStory('s1'), aStory('s2', { key: 'PAY-215', title: 'Refunds' })];

  function render(
    listed: readonly Story[] = stories,
    all = listed.length,
    isModerator = true,
  ): void {
    fixture = TestBed.createComponent(StoriesListComponent);
    fixture.componentRef.setInput('stories', listed);
    fixture.componentRef.setInput('counts', { active: 2, done: 0, all });
    fixture.componentRef.setInput('tab', StoryTab.Active);
    fixture.componentRef.setInput('activeId', 's1');
    fixture.componentRef.setInput('isModerator', isModerator);
    events = [];
    const component = fixture.componentInstance;
    component.tabPick.subscribe((tab) => events.push(tab));
    component.storyPick.subscribe((story) => events.push(`pick ${story.id}`));
    component.storyEdit.subscribe((story) => events.push(`edit ${story.id}`));
    component.storyDelete.subscribe((story) => events.push(`delete ${story.id}`));
    component.statusPick.subscribe((pick) => events.push(`${pick.story.id} ${pick.status}`));
    component.downloadCsv.subscribe(() => events.push('csv'));
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  }

  const filter = (label: string): HTMLButtonElement | undefined =>
    [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((tab) =>
      tab.textContent.includes(label),
    );

  it('should list a row per story with the filters and their counts', () => {
    render();

    expect(host.querySelectorAll('app-story-row')).toHaveLength(2);
    expect(filter('To do')?.getAttribute('aria-selected')).toBe('true');
    expect(filter('To do')?.textContent).toContain('2');
  });

  it('should emit the filter when one is picked', () => {
    render();

    filter('Done')?.click();

    expect(events).toEqual([StoryTab.Done]);
  });

  it('should pass the row events on with their story', () => {
    render();
    const row = fixture.debugElement.queryAll((node) => node.name === 'app-story-row').at(1);

    row?.triggerEventHandler('storyPick');
    row?.triggerEventHandler('storyEdit');
    row?.triggerEventHandler('storyDelete');
    row?.triggerEventHandler('statusPick', 'blocked');

    expect(events).toEqual(['pick s2', 'edit s2', 'delete s2', 's2 blocked']);
  });

  it('should emit a download when the CSV button is pressed', () => {
    render();

    host.querySelector<HTMLButtonElement>('.stories__csv')?.click();

    expect(events).toEqual(['csv']);
  });

  it.each([
    [0, true, ROOM_MESSAGES.noStoriesModerator],
    [0, false, ROOM_MESSAGES.noStoriesPlayer],
    [3, true, ROOM_MESSAGES.noStoriesInTab],
  ])('should explain the empty list when the room has %i stories', (all, isModerator, text) => {
    render([], all, isModerator);

    expect(host.querySelector('.stories__empty')?.textContent).toBe(text);
  });

  it('should say every story is estimated when the To do list is empty and all are done', () => {
    render([], 3);
    fixture.componentRef.setInput('counts', { active: 0, done: 3, all: 3 });
    fixture.detectChanges();

    expect(host.querySelector('.stories__empty')?.textContent).toBe(ROOM_MESSAGES.allStoriesDone);
  });
});
