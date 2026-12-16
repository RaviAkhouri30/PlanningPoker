import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import { IRealtimeStore, type StoreWrite } from '@core/interfaces/i-realtime-store';
import { USAGE_LIMITS } from '@shared/constants/usage-limits.constants';
import { Animal } from '@shared/enums/animal.enum';
import { DeckType } from '@shared/enums/deck-type.enum';
import { ParticipantRole } from '@shared/enums/participant-role.enum';
import {
  TEST_NOW,
  roomFields,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { RoomLimit, RoomLimitError } from '@shared/utils/room-quota.util';
import { RoomDefaultsService } from './room-defaults.service';
import { RoomsService } from './rooms.service';

describe('RoomsService', () => {
  const moderator = {
    displayName: 'Alex Kim',
    colour: 0,
    role: ParticipantRole.Player,
    avatar: Animal.Koala,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: testBackendProviders() });
  });

  it('should create the room, its code and the moderator seat in one commit', async () => {
    const roomId = await firstValueFrom(
      TestBed.inject(RoomsService).create({ name: 'Sprint 42', moderatorUid: 'mod', moderator }),
    );

    expect(roomId).toBe('sprint-42-aaaaaaaaaaaa');
    // A first room lets votes change after the flip (FIRST_ROOM_DEFAULTS).
    await expect(stored('rooms/sprint-42-aaaaaaaaaaaa')).resolves.toEqual({
      ...roomFields(),
      changeAfterFlip: true,
    });
    await expect(stored('roomCodes/AAAA-AAAA')).resolves.toEqual({ roomId });
    await expect(stored('rooms/sprint-42-aaaaaaaaaaaa/participants/mod')).resolves.toMatchObject({
      displayName: 'Alex Kim',
      votedRound: null,
      joinedAt: TEST_NOW,
    });
  });

  it('should start the room with the settings this browser last chose', async () => {
    TestBed.inject(RoomDefaultsService).remember({
      deck: DeckType.TShirt,
      autoStartNext: true,
      timerSeconds: 120,
      lockOnTimeUp: true,
    });

    await firstValueFrom(
      TestBed.inject(RoomsService).create({ name: 'Sprint 42', moderatorUid: 'mod', moderator }),
    );

    await expect(stored('rooms/sprint-42-aaaaaaaaaaaa')).resolves.toMatchObject({
      deck: 'tshirt',
      autoStartNext: true,
      timerSeconds: 120,
      lockOnTimeUp: true,
    });
  });

  it('should name a room "Planning poker" when no name is given', async () => {
    const roomId = await firstValueFrom(
      TestBed.inject(RoomsService).create({ name: '  ', moderatorUid: 'mod', moderator }),
    );

    expect(roomId).toBe('planning-poker-aaaaaaaaaaaa');
  });

  it('should retry with a new code when a commit fails', async () => {
    const store = TestBed.inject(IRealtimeStore);
    const commit = vi
      .spyOn(store, 'commit')
      .mockReturnValueOnce(throwError(() => new Error('taken')))
      .mockReturnValueOnce(of(undefined));

    await firstValueFrom(
      TestBed.inject(RoomsService).create({ name: 'A', moderatorUid: 'mod', moderator }),
    );

    expect(commit).toHaveBeenCalledTimes(2);
  });

  it('should count the moderator in and start the guest’s room count when creating', async () => {
    await firstValueFrom(
      TestBed.inject(RoomsService).create({ name: 'Sprint 42', moderatorUid: 'mod', moderator }),
    );

    await expect(stored('rooms/sprint-42-aaaaaaaaaaaa/counters/people')).resolves.toEqual({
      count: 1,
      last: 'mod',
      at: TEST_NOW,
    });
    await expect(stored('guests/mod')).resolves.toEqual({
      rooms: 1,
      windowStartedAt: TEST_NOW,
      lastRoomAt: TEST_NOW,
      lastRoomId: 'sprint-42-aaaaaaaaaaaa',
    });
  });

  it('should count on in the same day when the guest made a room earlier', async () => {
    const earlier = TEST_NOW - USAGE_LIMITS.roomCooldownMs;
    await seed({ 'guests/mod': { rooms: 3, windowStartedAt: earlier, lastRoomAt: earlier } });

    await firstValueFrom(
      TestBed.inject(RoomsService).create({ name: 'A', moderatorUid: 'mod', moderator }),
    );

    await expect(stored('guests/mod')).resolves.toMatchObject({
      rooms: 4,
      windowStartedAt: earlier,
      lastRoomAt: TEST_NOW,
    });
  });

  it('should refuse before writing when the last room was made moments ago', async () => {
    await seed({ 'guests/mod': { rooms: 1, windowStartedAt: TEST_NOW, lastRoomAt: TEST_NOW } });

    await expect(
      firstValueFrom(
        TestBed.inject(RoomsService).create({ name: 'A', moderatorUid: 'mod', moderator }),
      ),
    ).rejects.toEqual(new RoomLimitError(RoomLimit.TooSoon));
  });

  it('should start a new day’s count only on the first try when the day is over', async () => {
    const yesterday = TEST_NOW - USAGE_LIMITS.roomWindowMs;
    await seed({
      'guests/mod': {
        rooms: USAGE_LIMITS.roomsPerWindow,
        windowStartedAt: yesterday,
        lastRoomAt: yesterday,
      },
    });
    const store = TestBed.inject(IRealtimeStore);
    const commit = vi
      .spyOn(store, 'commit')
      .mockReturnValueOnce(throwError(() => new Error('refused')))
      .mockReturnValueOnce(of(undefined));

    await firstValueFrom(
      TestBed.inject(RoomsService).create({ name: 'A', moderatorUid: 'mod', moderator }),
    );

    const quotaKinds = commit.mock.calls.map(
      ([writes]) => writes.find((write: StoreWrite) => write.path === 'guests/mod')?.kind,
    );
    expect(quotaKinds).toEqual([StoreWriteKind.Set, StoreWriteKind.Update]);
  });

  it('should watch a room as a model, and null when missing', async () => {
    await seed({ 'rooms/r1': roomFields({ round: 4 }) });
    const rooms = TestBed.inject(RoomsService);

    await expect(firstValueFrom(rooms.watch('r1'))).resolves.toMatchObject({ id: 'r1', round: 4 });
    await expect(firstValueFrom(rooms.watch('none'))).resolves.toBeNull();
  });

  it('should find a room id by code, and null for an unknown code', async () => {
    await seed({ 'roomCodes/X7K2-92': { roomId: 'r1' } });
    const rooms = TestBed.inject(RoomsService);

    await expect(firstValueFrom(rooms.findRoomId('X7K2-92'))).resolves.toBe('r1');
    await expect(firstValueFrom(rooms.findRoomId('ZZZZ-ZZ'))).resolves.toBeNull();
  });
});
