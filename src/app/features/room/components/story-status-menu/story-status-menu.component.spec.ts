import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { aStory } from '../../testing/room-fixtures';
import { StoryStatusMenuComponent } from './story-status-menu.component';

describe('StoryStatusMenuComponent', () => {
  let fixture: ComponentFixture<StoryStatusMenuComponent>;

  function render(): HTMLElement {
    fixture = TestBed.createComponent(StoryStatusMenuComponent);
    fixture.componentRef.setInput('story', aStory('s1', { title: 'Refunds', status: 'blocked' }));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should offer every status but Estimated and mark the current one', () => {
    const element = render();
    const items = [...element.querySelectorAll<HTMLButtonElement>('.status-menu__item')];

    expect(element.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe(
      'Status of Refunds',
    );
    expect(items.map((item) => item.textContent.trim())).toEqual([
      'To estimate',
      'Needs info',
      'Blocked',
      'Deferred',
      'Split',
      'Skipped',
      'Dropped',
    ]);
    expect(items.map((item) => item.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false',
      'false',
      'false',
    ]);
  });

  it('should pass on the status picked', () => {
    const element = render();
    const picked = vi.fn();
    fixture.componentInstance.statusPick.subscribe(picked);

    element.querySelectorAll<HTMLButtonElement>('.status-menu__item')[4]?.click();

    expect(picked).toHaveBeenCalledWith('split');
  });

  it('should ask to close when Escape or Close is pressed', () => {
    const element = render();
    const closed = vi.fn();
    fixture.componentInstance.menuClose.subscribe(closed);

    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    element.querySelector<HTMLButtonElement>('[aria-label="Close the status menu"]')?.click();

    expect(closed).toHaveBeenCalledTimes(2);
  });
});
