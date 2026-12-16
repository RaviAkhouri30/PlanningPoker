import { TestBed } from '@angular/core/testing';
import { ROOM_MESSAGES } from '../../models/room-messages.constants';
import { TableWelcomeComponent } from './table-welcome.component';

describe('TableWelcomeComponent', () => {
  function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(TableWelcomeComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const title = element.querySelector('.welcome__title')?.textContent;
    const text = element.querySelector('.welcome__text')?.textContent;
    const button = element.querySelector<HTMLButtonElement>('.btn--lg');
    return { fixture, element, title, text, button };
  }

  it('should hand the moderator the link to share at an empty table', () => {
    const { fixture, element, title } = render({
      waitingForTeam: true,
      isModerator: true,
      link: 'https://poker.test/room/x',
    });
    let copies = 0;
    fixture.componentInstance.copyLink.subscribe(() => (copies += 1));

    element.querySelector<HTMLButtonElement>('.welcome__link button')!.click();

    expect(title).toBe(ROOM_MESSAGES.tableReady);
    expect(element.querySelector('.welcome__url')?.textContent).toBe('https://poker.test/room/x');
    expect(copies).toBe(1);
  });

  it('should tell a player at an empty table to wait for the others', () => {
    const { element, title } = render({ waitingForTeam: true });

    expect(title).toBe(ROOM_MESSAGES.noPlayers);
    expect(element.querySelector('.welcome__link')).toBeNull();
  });

  it('should let the moderator start voting on the story up next', () => {
    const { fixture, title, button } = render({ hasUpNext: true, isModerator: true });
    let starts = 0;
    fixture.componentInstance.startVoting.subscribe(() => (starts += 1));

    button!.click();

    expect(title).toBe(ROOM_MESSAGES.readyToVote);
    expect(button?.textContent.trim()).toBe('Start voting');
    expect(starts).toBe(1);
  });

  it('should tell a player the moderator will start voting', () => {
    const { text, button } = render({ hasUpNext: true });

    expect(text).toBe(ROOM_MESSAGES.waitingToStart);
    expect(button).toBeNull();
  });

  it('should count the settled stories and offer another one when all are estimated', () => {
    const { fixture, title, text, button } = render({ settledCount: 3, isModerator: true });
    let adds = 0;
    fixture.componentInstance.addStory.subscribe(() => (adds += 1));

    button!.click();

    expect(title).toBe(ROOM_MESSAGES.allEstimated);
    expect(text).toBe(`3 ${ROOM_MESSAGES.settledSuffix}`);
    expect(button?.textContent.trim()).toBe(ROOM_MESSAGES.addAnotherStory);
    expect(adds).toBe(1);
  });

  it('should ask the moderator for the first story', () => {
    const { title, text, button } = render({ isModerator: true });

    expect(title).toBe(ROOM_MESSAGES.noStory);
    expect(text).toBe(ROOM_MESSAGES.firstStoryModerator);
    expect(button?.textContent.trim()).toBe(ROOM_MESSAGES.addFirstStory);
  });

  it('should tell a player the first story is on its way', () => {
    const { text, button } = render({});

    expect(text).toBe(ROOM_MESSAGES.firstStoryPlayer);
    expect(button).toBeNull();
  });
});
