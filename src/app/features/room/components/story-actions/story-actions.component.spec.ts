import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { StoryRowStatus } from '../../models/story-row-status.enum';
import { type IStoryRow } from '../../models/story-row';
import { aStory } from '../../testing/room-fixtures';
import { StoryActionsComponent } from './story-actions.component';

describe('StoryActionsComponent', () => {
  let fixture: ComponentFixture<StoryActionsComponent>;
  const row: IStoryRow = {
    story: aStory('s1', { title: 'Refunds', status: 'blocked' }),
    status: StoryRowStatus.Blocked,
    statusLabel: 'Blocked',
    pickLabel: 'Vote',
  };

  function render(menuOpen: boolean, current: IStoryRow = row): HTMLElement {
    fixture = TestBed.createComponent(StoryActionsComponent);
    fixture.componentRef.setInput('row', current);
    fixture.componentRef.setInput('menuOpen', menuOpen);
    fixture.componentRef.setInput('menuId', 'status-menu-s1');
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function menuButton(element: HTMLElement): HTMLButtonElement | null {
    return element.querySelector('[aria-label="Change status: Refunds"]');
  }

  it('should say the menu is open and point at it when it is', () => {
    const button = menuButton(render(true));

    expect(button?.getAttribute('aria-expanded')).toBe('true');
    expect(button?.getAttribute('aria-controls')).toBe('status-menu-s1');
  });

  it('should say the menu is closed, pointing at nothing, when it is', () => {
    const button = menuButton(render(false));

    expect(button?.getAttribute('aria-expanded')).toBe('false');
    expect(button?.hasAttribute('aria-controls')).toBe(false);
  });

  it('should hide the vote button for the story on the table', () => {
    const element = render(false, { ...row, pickLabel: null });

    expect(element.querySelector('.actions__pick')).toBeNull();
  });

  it('should ask to vote, edit, delete or open the menu when each button is pressed', () => {
    const element = render(false);
    const events: string[] = [];
    const component = fixture.componentInstance;
    component.pick.subscribe(() => events.push('pick'));
    component.edit.subscribe(() => events.push('edit'));
    component.remove.subscribe(() => events.push('remove'));
    component.menuToggle.subscribe(() => events.push('menu'));

    element.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
      button.click();
    });

    expect(events).toEqual(['pick', 'edit', 'remove', 'menu']);
  });
});
