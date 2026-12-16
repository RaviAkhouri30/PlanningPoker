import { RoomRole } from '@shared/enums/room-role.enum';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, type Subscription, firstValueFrom, of, throwError } from 'rxjs';
import { FAKE_GUEST_UID } from '@core/backends/fake/fake-auth.service';
import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { IRealtimeStore } from '@core/interfaces/i-realtime-store';
import { IServerClock } from '@core/interfaces/i-server-clock';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { PAGE_VISIBLE } from '@core/tokens/page-visible.token';
import {
  AUTO_REVEAL_DELAY_MS,
  HEARTBEAT_INTERVAL_MS,
  VOTE_GAP_MS,
} from '@shared/constants/room.constants';
import {
  TEST_NOW,
  participantFields,
  refused,
  roomFields,
  seed,
  stored,
  testBackendProviders,
  testClock,
} from '@shared/testing/test-backend';
import { ParticipantsService } from '@shared/services/participants.service';
import { RoomStatus } from '../models/i-room-state';
import { ROOM_MESSAGES } from '../models/room-messages.constants';
import { ToastService } from '@shared/services/toast.service';
import { storyFields } from '../testing/room-fixtures';
import { RoomViewModel } from './room.view-model';

/** The moderator is the signed-in fake guest. */
const ME = FAKE_GUEST_UID;

describe('RoomViewModel', () => {
  let subscription: Subscription | undefined;
  let visible: BehaviorSubject<boolean>;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'setTimeout', 'clearInterval', 'clearTimeout'] });
    visible = new BehaviorSubject(true);
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        provideRouter([]),
        { provide: APP_ORIGIN, useValue: 'https://planningpoker.test' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ roomId: 'room-aaaaaaaaaaaa' }) } },
        },
        { provide: PAGE_VISIBLE, useFactory: () => visible },
        RoomViewModel,
      ],
    });
    vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => undefined);
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Alex Kim'));
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: ME, activeStoryId: 's1' }),
      [`rooms/room-aaaaaaaaaaaa/participants/${ME}`]: participantFields({
        displayName: 'Alex Kim',
      }),
      'rooms/room-aaaaaaaaaaaa/participants/maya': participantFields({
        displayName: 'Maya Chen',
        colour: 1,
      }),
      'rooms/room-aaaaaaaaaaaa/stories/s1': storyFields(),
    });
  });

  afterEach(() => {
    subscription?.unsubscribe();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function start(): RoomViewModel {
    const model = TestBed.inject(RoomViewModel);
    subscription = model.init().subscribe();
    return model;
  }

  it('should combine the room, its people and stories', () => {
    const model = start();

    expect(model.view().status).toBe(RoomStatus.Ready);
    expect(model.isModerator()).toBe(true);
    expect(model.activeStory()?.title).toBe('Save cards');
    expect(model.tableSeats().map((seat) => seat.shortName)).toEqual(['You', 'Maya']);
    expect(model.playerCount()).toBe(2);
    expect(model.canVote()).toBe(true);
    expect(model.link).toBe('planningpoker.test/r/room-aaaaaaaaaaaa');
  });

  it('should list the room on My rooms as its moderator when the room opens', () => {
    start();

    expect(TestBed.inject(MyRoomsService).rooms()).toEqual([
      expect.objectContaining({ id: 'room-aaaaaaaaaaaa', role: RoomRole.Moderator }),
    ]);
  });

  it('should know the room by the name this browser saved, for the loading skeleton', () => {
    const model = TestBed.inject(RoomViewModel);
    expect(model.savedName()).toBeNull();

    TestBed.inject(MyRoomsService).remember({
      id: 'room-aaaaaaaaaaaa',
      name: 'Sprint 42',
      code: 'AAAA-AAAA',
      role: RoomRole.Player,
      lastVisit: 0,
    });

    expect(model.savedName()).toBe('Sprint 42');
  });

  it('should list the room once with the seat role when someone else moderates', async () => {
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: 'maya', activeStoryId: 's1' }),
      [`rooms/room-aaaaaaaaaaaa/participants/${ME}`]: participantFields({ role: 'spectator' }),
    });
    const remember = vi.spyOn(TestBed.inject(MyRoomsService), 'remember');
    start();

    await seed({
      'rooms/room-aaaaaaaaaaaa/participants/sam': participantFields({ displayName: 'Sam' }),
    });

    expect(remember).toHaveBeenCalledTimes(1);
    expect(remember).toHaveBeenCalledWith(expect.objectContaining({ role: RoomRole.Spectator }));
  });

  it('should count the timer down and who is online when the clock ticks', () => {
    const now = vi.spyOn(testClock, 'now').mockReturnValue(TEST_NOW + 15_000);
    const model = start();

    expect(model.countdown.label()).toBe('00:45');
    expect(model.onlineCount()).toBe(2);
    now.mockReturnValue(TEST_NOW + 16_000);
    vi.advanceTimersByTime(1000);
    expect(model.countdown.label()).toBe('00:44');
  });

  it('should count down from the server time when this device’s clock runs fast', () => {
    vi.spyOn(TestBed.inject(IServerClock), 'offset').mockReturnValue(of(-75_000));
    vi.spyOn(testClock, 'now').mockReturnValue(TEST_NOW + 75_000 + 15_000);
    const model = start();

    vi.advanceTimersByTime(0);

    expect(model.countdown.label()).toBe('00:45');
    expect(model.canVote()).toBe(true);
  });

  it('should show my vote and, once revealed, everyone’s cards and the stats', async () => {
    const model = start();

    model.commands.pick('5');
    expect(model.view().myCard).toBe('5');
    expect(model.votedCount()).toBe(1);

    await seed({ 'rooms/room-aaaaaaaaaaaa/rounds/1/votes/maya': { value: '8' } });
    model.commands.reveal();

    expect(model.view().room?.revealed).toBe(true);
    expect(model.stats()?.numericCount).toBe(2);
    expect(model.canVote()).toBe(false);
  });

  it('should flip automatically a moment after the last player votes', async () => {
    const model = start();
    model.commands.pick('5');
    await seed({
      'rooms/room-aaaaaaaaaaaa/participants/maya': participantFields({
        displayName: 'Maya Chen',
        votedRound: 1,
      }),
    });

    vi.advanceTimersByTime(AUTO_REVEAL_DELAY_MS - 1);
    expect(model.view().room?.revealed).toBe(false);
    vi.advanceTimersByTime(1);

    expect(model.view().room?.revealed).toBe(true);
  });

  it('should tell the room it is still there', async () => {
    start();

    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);

    await expect(stored(`rooms/room-aaaaaaaaaaaa/participants/${ME}`)).resolves.toMatchObject({
      lastSeenAt: TEST_NOW,
    });
  });

  it('should not tell the room anything when the tab is hidden', () => {
    const beat = vi.spyOn(TestBed.inject(ParticipantsService), 'heartbeat');
    visible.next(false);
    start();

    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 3);

    expect(beat).not.toHaveBeenCalled();
  });

  it('should beat at once when the tab comes back after the minute has passed', () => {
    const beat = vi.spyOn(TestBed.inject(ParticipantsService), 'heartbeat');
    start();
    visible.next(false);
    vi.spyOn(testClock, 'now').mockReturnValue(TEST_NOW + HEARTBEAT_INTERVAL_MS * 2);

    visible.next(true);
    vi.advanceTimersByTime(0);

    expect(beat).toHaveBeenCalledTimes(1);
  });

  it('should keep to the minute when the tab comes back within it', () => {
    const beat = vi.spyOn(TestBed.inject(ParticipantsService), 'heartbeat');
    start();
    visible.next(false);

    visible.next(true);
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS - 1);
    expect(beat).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);

    expect(beat).toHaveBeenCalledTimes(1);
  });

  it('should say when the room is gone or cannot be read', () => {
    const watch = vi.spyOn(TestBed.inject(IRealtimeStore), 'watchDocument');
    watch.mockReturnValueOnce(throwError(() => new Error('denied')));

    expect(start().view().status).toBe(RoomStatus.Failed);
  });

  it('should say the app is paused when the room is refused', () => {
    vi.spyOn(TestBed.inject(IRealtimeStore), 'watchDocument').mockReturnValueOnce(
      throwError(() => refused()),
    );

    expect(start().view().status).toBe(RoomStatus.Paused);
  });

  it('should say the room is gone, not fail, when the moderator deletes it meanwhile', async () => {
    const model = start();
    const store = TestBed.inject(IRealtimeStore);

    await firstValueFrom(
      store.commit([{ kind: StoreWriteKind.Delete, path: 'rooms/room-aaaaaaaaaaaa' }]),
    );
    await firstValueFrom(
      store.commit([
        { kind: StoreWriteKind.Delete, path: `rooms/room-aaaaaaaaaaaa/participants/${ME}` },
      ]),
    );

    expect(model.view().status).toBe(RoomStatus.Missing);
    // Nothing is watched any more: the seat's deletion never reached the page.
    expect(model.view().people).toHaveLength(2);
  });

  it('should keep going and say so when a write fails', async () => {
    const model = start();
    vi.useFakeTimers();
    vi.spyOn(TestBed.inject(IRealtimeStore), 'commit').mockReturnValueOnce(
      throwError(() => new Error('offline')),
    );

    model.commands.pick('5');
    model.commands.pick('3');
    await vi.advanceTimersByTimeAsync(VOTE_GAP_MS);

    expect(model.view().myCard).toBe('3');
  });

  it('should say a write was refused when the rules turn it down', async () => {
    const model = start();
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    vi.spyOn(TestBed.inject(IRealtimeStore), 'commit').mockReturnValueOnce(
      throwError(() => refused()),
    );

    model.commands.pick('5');

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith(ROOM_MESSAGES.actionRefused, expect.anything());
    });
  });
});
