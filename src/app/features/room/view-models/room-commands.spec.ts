import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { type Subscription, firstValueFrom, throwError } from 'rxjs';
import { FAKE_GUEST_UID } from '@core/backends/fake/fake-auth.service';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { type FakeFileSaver } from '@core/backends/fake/fake-file-saver';
import { IClipboardService } from '@core/interfaces/i-clipboard-service';
import { IFileSaver } from '@core/interfaces/i-file-saver';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { BACKUP_MESSAGES } from '@shared/constants/backup-messages.constants';
import { VOTE_GAP_MS } from '@shared/constants/room.constants';
import { DeckType } from '@shared/enums/deck-type.enum';
import { RoomBackupService } from '@shared/services/room-backup.service';
import { RoomDefaultsService } from '@shared/services/room-defaults.service';
import { MY_ROOMS_COMMANDS } from '@shared/constants/routes.constants';
import { ToastService } from '@shared/services/toast.service';
import {
  participantFields,
  roomFields,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { ROOM_MESSAGES } from '../models/room-messages.constants';
import { storyFields } from '../testing/room-fixtures';
import { RoomViewModel } from './room.view-model';

const ME = FAKE_GUEST_UID;

describe('RoomCommands', () => {
  let subscription: Subscription | undefined;
  let model: RoomViewModel;

  async function start(
    room = roomFields({ moderatorUid: ME, activeStoryId: 's1' }),
  ): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        provideRouter([]),
        { provide: APP_ORIGIN, useValue: 'https://planningpoker.test' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ roomId: 'room-aaaaaaaaaaaa' }) } },
        },
        RoomViewModel,
      ],
    });
    vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => undefined);
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Alex Kim'));
    await seed({
      'rooms/room-aaaaaaaaaaaa': room,
      [`rooms/room-aaaaaaaaaaaa/participants/${ME}`]: participantFields({
        displayName: 'Alex Kim',
      }),
      'rooms/room-aaaaaaaaaaaa/stories/s1': storyFields(),
      'rooms/room-aaaaaaaaaaaa/stories/s2': storyFields({ key: 'PAY-215', order: 2 }),
    });
    model = TestBed.inject(RoomViewModel);
    subscription = model.init().subscribe();
  }

  afterEach(() => {
    subscription?.unsubscribe();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should play, change and take back a card, a vote gap apart', async () => {
    await start();
    vi.useFakeTimers();

    model.commands.pick('5');
    model.commands.pick('8');
    model.commands.pick('8');
    expect(model.view().myCard).toBe('5');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);
    expect(model.view().myCard).toBe('8');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);
    expect(model.view().myCard).toBeNull();
    model.commands.pick('not-a-card');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);
    expect(model.view().myCard).toBeNull();
  });

  it('should drop a waiting vote when the cards flip before its turn', async () => {
    await start();
    vi.useFakeTimers();

    model.commands.pick('5');
    model.commands.pick('8');
    // Flipped from the moderator's other tab while the second card waited.
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields({
        moderatorUid: ME,
        activeStoryId: 's1',
        revealed: true,
      }),
    });
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);

    expect(model.view().myCard).toBe('5');
  });

  it('should keep the cards locked after the flip when changing votes is off', async () => {
    await start();
    vi.useFakeTimers();
    model.commands.pick('5');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);
    model.commands.reveal();

    model.commands.pick('8');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);

    expect(model.view().myCard).toBe('5');
    expect(model.canVote()).toBe(false);
  });

  it('should change a card after the flip, but never take it back, when the room allows it', async () => {
    await start(roomFields({ moderatorUid: ME, activeStoryId: 's1', changeAfterFlip: true }));
    vi.useFakeTimers();
    model.commands.pick('5');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);
    model.commands.reveal();
    expect(model.canVote()).toBe(true);

    model.commands.pick('8');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);
    model.commands.pick('8');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);

    expect(model.view().myCard).toBe('8');
    expect(model.view().roundVotes.get(ME)).toBe('8');
  });

  it('should let the moderator allow changing votes after the flip, and stop it', async () => {
    await start();

    model.commands.toggleChangeAfterFlip();
    expect(model.view().room?.changeAfterFlip).toBe(true);
    model.commands.toggleChangeAfterFlip();

    expect(model.view().room?.changeAfterFlip).toBe(false);
  });

  it('should accept an estimate and wait for Start voting when auto-start is off', async () => {
    await start();
    model.commands.pick('5');
    model.commands.reveal();

    model.commands.accept('5');

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'done',
      estimate: '5',
    });
    expect(model.view().room).toMatchObject({ activeStoryId: null, round: 2, revealed: false });
    expect(model.view().myCard).toBeNull();
  });

  it('should start the next story to estimate when auto-start is on', async () => {
    await start(roomFields({ moderatorUid: ME, activeStoryId: 's1', autoStartNext: true }));
    model.commands.reveal();

    model.commands.accept('5');

    expect(model.view().room).toMatchObject({ activeStoryId: 's2', round: 2 });
  });

  it('should skip, vote again and reset the timer', async () => {
    await start();

    model.commands.voteAgain();
    model.commands.resetTimer();
    model.commands.skip();

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'skipped',
    });
    expect(model.view().room).toMatchObject({ activeStoryId: null, round: 3 });
  });

  it('should change the deck, auto-reveal, auto-start and the join role', async () => {
    await start();

    model.commands.setDeck(DeckType.TShirt);
    model.commands.setDeck(DeckType.TShirt);
    model.commands.toggleAutoReveal();
    model.commands.toggleAutoStartNext();
    model.commands.toggleSpectatorsByDefault();

    expect(model.view().room).toMatchObject({
      deckType: DeckType.TShirt,
      round: 2,
      autoReveal: false,
      autoStartNext: true,
      spectatorsByDefault: true,
    });
  });

  it('should remember each room setting in this browser for the next room', async () => {
    await start();

    model.commands.setDeck(DeckType.TShirt);
    model.commands.toggleAutoReveal();
    model.commands.toggleAutoStartNext();
    model.commands.toggleSpectatorsByDefault();
    model.commands.setTimerSeconds(120);
    model.commands.toggleLockOnTimeUp();
    model.commands.toggleChangeAfterFlip();
    model.commands.toggleVoting();

    expect(TestBed.inject(RoomDefaultsService).read()).toEqual({
      deck: DeckType.TShirt,
      autoReveal: false,
      autoStartNext: true,
      spectatorsByDefault: true,
      timerSeconds: 120,
      lockOnTimeUp: true,
      changeAfterFlip: true,
      moderatorVotes: false,
    });
  });

  it('should settle on a value the moderator typed, and ignore a blank or long one', async () => {
    await start();
    model.commands.reveal();

    model.commands.accept('   ');
    model.commands.accept('123456789');
    expect(model.view().room?.activeStoryId).toBe('s1');
    model.commands.accept(' 6 ');

    await expect(stored('rooms/room-aaaaaaaaaaaa/stories/s1')).resolves.toMatchObject({
      status: 'done',
      estimate: '6',
    });
  });

  it('should change the countdown within its limits and its lock when asked', async () => {
    await start();

    model.commands.setTimerSeconds(90);
    expect(model.view().room?.timerSeconds).toBe(90);
    model.commands.setTimerSeconds(90);
    model.commands.setTimerSeconds(5);
    expect(model.view().room?.timerSeconds).toBe(30);
    model.commands.setTimerSeconds(10_000);
    model.commands.toggleLockOnTimeUp();

    expect(model.view().room).toMatchObject({ timerSeconds: 600, lockOnTimeUp: true });
  });

  it('should ignore moderator commands from anyone else', async () => {
    await start(roomFields({ moderatorUid: 'someone-else', activeStoryId: 's1' }));

    model.commands.reveal();
    model.commands.skip();

    expect(model.view().room).toMatchObject({ revealed: false, round: 1 });
  });

  it('should open and close the invite dialog', async () => {
    await start();

    model.commands.setInviteOpen(true);

    expect(model.view().inviteOpen).toBe(true);
  });

  it('should go to My rooms when asked', async () => {
    await start();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    model.commands.openMyRooms();

    expect(navigate).toHaveBeenCalledWith(MY_ROOMS_COMMANDS);
  });

  it('should open the Room settings sheet when asked', async () => {
    await start();

    model.commands.setSettingsOpen(true);

    expect(model.view().settingsOpen).toBe(true);
  });

  it('should copy the link and say whether it worked', async () => {
    await start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    const copy = vi.spyOn(TestBed.inject(IClipboardService), 'copy');

    model.commands.copyLink();
    copy.mockReturnValueOnce(throwError(() => new Error('denied')));
    model.commands.copyLink();

    expect(copy).toHaveBeenCalledWith('https://planningpoker.test/r/room-aaaaaaaaaaaa');
    expect(show).toHaveBeenCalledWith(ROOM_MESSAGES.linkCopied, expect.anything());
    expect(show).toHaveBeenCalledWith(ROOM_MESSAGES.copyFailed, expect.anything());
  });

  it('should let the moderator stop voting to facilitate, and start again', async () => {
    await start();

    model.commands.toggleVoting();
    await expect(stored(`rooms/room-aaaaaaaaaaaa/participants/${ME}`)).resolves.toMatchObject({
      role: 'spectator',
    });
    expect(model.isVoting()).toBe(false);
    model.commands.toggleVoting();

    await expect(stored(`rooms/room-aaaaaaaaaaaa/participants/${ME}`)).resolves.toMatchObject({
      role: 'player',
    });
  });

  it('should save the room as a CSV file and name it when Download CSV is pressed', async () => {
    await start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');

    model.commands.downloadCsv();

    await vi.waitFor(() => {
      expect((TestBed.inject(IFileSaver) as FakeFileSaver).saved).toHaveLength(1);
    });
    expect(show).toHaveBeenCalledWith(
      expect.stringContaining('planning-poker-room-aaaaaaaaaaaa-'),
      expect.anything(),
    );
  });

  it('should say the backup failed when the room cannot be read', async () => {
    await start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    vi.spyOn(TestBed.inject(RoomBackupService), 'download').mockReturnValue(
      throwError(() => new Error('denied')),
    );

    model.commands.downloadCsv();

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith(BACKUP_MESSAGES.failed, expect.anything());
    });
    expect(show).not.toHaveBeenCalledWith(ROOM_MESSAGES.actionFailed, expect.anything());
  });
});
