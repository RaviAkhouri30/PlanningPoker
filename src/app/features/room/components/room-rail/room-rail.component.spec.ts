import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { RailTab } from '../../models/rail-tab.enum';
import { RoomRailComponent } from './room-rail.component';

describe('RoomRailComponent', () => {
  let fixture: ComponentFixture<RoomRailComponent>;
  let host: HTMLElement;
  let events: unknown[];

  function render(tab: RailTab, isModerator = true): void {
    fixture = TestBed.createComponent(RoomRailComponent);
    fixture.componentRef.setInput('tab', tab);
    fixture.componentRef.setInput('storyCount', 3);
    fixture.componentRef.setInput('peopleCount', 6);
    fixture.componentRef.setInput('isModerator', isModerator);
    events = [];
    fixture.componentInstance.tabPick.subscribe((picked) => events.push(picked));
    fixture.componentInstance.addStory.subscribe(() => events.push('add'));
    fixture.componentInstance.invite.subscribe(() => events.push('invite'));
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  }

  const button = (text: string): HTMLButtonElement | undefined =>
    [...host.querySelectorAll<HTMLButtonElement>('button')].find((item) =>
      item.textContent.includes(text),
    );

  it('should switch to People when its tab is picked, with both counts shown', () => {
    render(RailTab.Stories);

    button('People')?.click();

    expect(button('Stories')?.textContent).toContain('3');
    expect(button('People')?.textContent).toContain('6');
    expect(events).toEqual([RailTab.People]);
  });

  it('should offer Add story to the moderator on Stories', () => {
    render(RailTab.Stories);

    button('Add story')?.click();

    expect(host.querySelector('[role="tabpanel"]')?.getAttribute('aria-label')).toBe('Stories');
    expect(events).toEqual(['add']);
  });

  it('should offer no footer to a player on Stories', () => {
    render(RailTab.Stories, false);

    expect(host.querySelector('.rail__foot')).toBeNull();
  });

  it('should offer the invite on People to everyone', () => {
    render(RailTab.People, false);

    button('Invite your team')?.click();

    expect(host.querySelector('[role="tabpanel"]')?.getAttribute('aria-label')).toBe('People');
    expect(events).toEqual(['invite']);
  });
});
