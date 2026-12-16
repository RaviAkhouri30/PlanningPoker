import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FAKE_GUEST_UID } from '@core/backends/fake/fake-auth.service';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import {
  TEST_NOW,
  participantFields,
  roomFields,
  seed,
  testBackendProviders,
  testClock,
} from '@shared/testing/test-backend';
import RoomPageComponent from './room-page.component';
import { ROOM_MESSAGES } from './models/room-messages.constants';
import { cardNamed, storyFields } from './testing/room-fixtures';

describe('RoomPageComponent', () => {
  let fixture: ComponentFixture<RoomPageComponent>;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function render(moderatorUid = FAKE_GUEST_UID, role = 'player'): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        provideRouter([]),
        { provide: APP_ORIGIN, useValue: 'https://planningpoker.test' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ roomId: 'room-aaaaaaaaaaaa' }) } },
        },
      ],
    });
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Alex Kim'));
    await seed({
      // The lock on, so the time-up specs see voting close.
      'rooms/room-aaaaaaaaaaaa': roomFields({
        moderatorUid,
        activeStoryId: 's1',
        lockOnTimeUp: true,
      }),
      [`rooms/room-aaaaaaaaaaaa/participants/${FAKE_GUEST_UID}`]: participantFields({
        displayName: 'Alex Kim',
        role,
      }),
      'rooms/room-aaaaaaaaaaaa/stories/s1': storyFields(),
    });
    fixture = TestBed.createComponent(RoomPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function click(page: HTMLElement, selector: string): void {
    page.querySelector<HTMLButtonElement>(selector)?.click();
    fixture.detectChanges();
  }

  function button(page: HTMLElement, text: string): HTMLButtonElement | undefined {
    return [...page.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => (item.getAttribute('aria-label') ?? item.textContent.trim()) === text,
    );
  }

  async function seedRoom(fields: Record<string, unknown>): Promise<void> {
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: FAKE_GUEST_UID, ...fields }),
    });
    fixture.detectChanges();
  }

  it('should show the moderator who votes the story bar, the table, the cards and the round tools', async () => {
    const page = await render();

    expect(page.querySelector('h1')?.textContent).toContain('Save cards');
    expect(page.querySelectorAll('app-table-seat')).toHaveLength(1);
    expect(page.querySelectorAll('app-card-picker .card')).toHaveLength(13);
    expect(page.querySelector('app-round-tools')).not.toBeNull();
    expect(page.textContent).toContain(ROOM_MESSAGES.pickCard);
  });

  it('should vote, reveal and show the results on the mat with the cards locked', async () => {
    const page = await render();

    cardNamed(page, 'Vote 5')?.click();
    fixture.detectChanges();
    button(page, 'Reveal cards')?.click();
    fixture.detectChanges();

    expect(page.querySelector('app-results-panel')).not.toBeNull();
    expect(page.textContent).toContain(ROOM_MESSAGES.cardsLocked);
    expect(cardNamed(page, 'Vote 5')?.disabled).toBe(true);
  });

  it('should ask for a change of mind after the flip when the room allows it', async () => {
    const page = await render();
    cardNamed(page, 'Vote 5')?.click();
    fixture.detectChanges();
    button(page, 'Reveal cards')?.click();
    fixture.detectChanges();

    button(page, 'Allow changing votes after the flip')?.click();
    fixture.detectChanges();

    expect(page.textContent).toContain(ROOM_MESSAGES.changedMind);
    expect(page.textContent).toContain('Pick another card until Alex settles the estimate.');
    expect(cardNamed(page, 'Vote 8')?.disabled).toBe(false);
  });

  it('should open the invite dialog from the header', async () => {
    const page = await render();

    click(page, 'app-room-header .bar__invite');

    expect(page.querySelector('app-invite-dialog dialog')?.hasAttribute('open')).toBe(true);
  });

  it('should open Room settings from the header', async () => {
    const page = await render();

    button(page, 'Room settings')?.click();
    fixture.detectChanges();

    expect(page.querySelector('app-room-settings dialog')?.hasAttribute('open')).toBe(true);
  });

  it('should open the story dialog when the moderator clicks Add story in the rail', async () => {
    const page = await render();

    click(page, '.rail__foot .btn--primary');

    expect(page.querySelector('app-add-story-dialog dialog')?.hasAttribute('open')).toBe(true);
  });

  it('should switch the rail to the people when its tab is picked', async () => {
    const page = await render();

    [...page.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
      .find((tab) => tab.textContent.includes('People'))
      ?.click();
    fixture.detectChanges();

    expect(page.querySelector('app-people-list')).not.toBeNull();
    expect(page.querySelector('app-stories-list')).toBeNull();
  });

  it('should open the tour for the moderator on the first visit, and close it on skip', async () => {
    const page = await render();

    expect(page.querySelector('app-room-tour')?.textContent).toContain('Step 1 of');
    click(page, '.coach__skip');

    expect(page.querySelector('app-room-tour')).toBeNull();
  });

  it('should close voting and light the timer when time is up', async () => {
    vi.spyOn(testClock, 'now').mockReturnValue(TEST_NOW + 61_000);
    const page = await render();

    expect(page.textContent).toContain(ROOM_MESSAGES.votingClosed);
    expect(cardNamed(page, 'Vote 5')?.disabled).toBe(true);
    expect(page.querySelector('[role="timer"]')?.getAttribute('data-phase')).toBe('up');
    expect(page.querySelector('.tools__btn--alert')?.textContent).toContain('Reset timer');
  });

  it('should keep the room name as the main heading when no story waits for a vote', async () => {
    const page = await render();

    await seed({
      'rooms/room-aaaaaaaaaaaa/stories/s1': storyFields({ status: 'done', estimate: '5' }),
    });
    await seedRoom({ activeStoryId: null });

    expect(page.querySelector('h1')?.textContent).toContain('Sprint 42');
    expect(page.querySelector('app-table-welcome')?.textContent).toContain(
      'Every story has an estimate',
    );
  });

  it('should offer Start voting on the mat when a story waits and no round runs', async () => {
    const page = await render();

    await seedRoom({ activeStoryId: null });
    button(page, 'Start voting')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.querySelector('h1')?.textContent).toContain('Save cards');
    expect(button(page, 'Stop voting')).toBeDefined();
  });

  it('should tell a player to wait for the moderator when no round runs', async () => {
    const page = await render('someone-else');

    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: 'someone-else', activeStoryId: null }),
    });
    fixture.detectChanges();

    expect(button(page, 'Start voting')).toBeUndefined();
    expect(page.querySelector('app-table-welcome')?.textContent).toContain(
      ROOM_MESSAGES.waitingToStart,
    );
    expect(page.querySelector('app-card-picker')?.textContent).toContain(
      ROOM_MESSAGES.cardsWaiting,
    );
  });

  it('should show a facilitating moderator the note, and Vote too opens Room settings', async () => {
    const page = await render(FAKE_GUEST_UID, 'spectator');

    expect(page.querySelector('app-card-picker')).toBeNull();
    button(page, 'Vote too')?.click();
    fixture.detectChanges();

    expect(page.querySelector('app-facilitator-note')).not.toBeNull();
    expect(page.textContent).toContain(ROOM_MESSAGES.toolsLater);
    expect(page.querySelector('app-room-settings dialog')?.hasAttribute('open')).toBe(true);
  });

  it('should hide moderator tools from others and tell spectators they are watching', async () => {
    const page = await render('someone-else', 'spectator');

    expect(page.querySelector('app-round-tools')).toBeNull();
    expect(button(page, 'Room settings')).toBeUndefined();
    expect(page.textContent).toContain(ROOM_MESSAGES.spectating);
  });
});
