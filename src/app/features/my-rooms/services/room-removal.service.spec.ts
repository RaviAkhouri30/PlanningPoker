import { TestBed } from '@angular/core/testing';
import { NEVER, firstValueFrom, throwError } from 'rxjs';
import { FAKE_GUEST_UID } from '@core/backends/fake/fake-auth.service';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { IRealtimeStore } from '@core/interfaces/i-realtime-store';
import { RoomRole } from '@shared/enums/room-role.enum';
import { type ISavedRoom } from '@shared/interfaces/i-saved-room';
import {
  participantFields,
  roomFields,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { REMOVAL_TIMEOUT_MS } from '../models/my-rooms-messages.constants';
import { RoomRemoval } from '../models/room-removal.enum';
import { RoomRemovalService } from './room-removal.service';

describe('RoomRemovalService', () => {
  const seat = `rooms/room-aaaaaaaaaaaa/participants/${FAKE_GUEST_UID}`;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: testBackendProviders() });
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Maya'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function remove(role: RoomRole): Promise<RoomRemoval> {
    const room: ISavedRoom = {
      id: 'room-aaaaaaaaaaaa',
      name: 'Sprint',
      code: '',
      role,
      lastVisit: 1,
    };
    return firstValueFrom(TestBed.inject(RoomRemovalService).remove(room));
  }

  function refuse(): void {
    vi.spyOn(TestBed.inject(IRealtimeStore), 'commit').mockReturnValue(
      throwError(() => new Error('denied')),
    );
  }

  it('should delete the room when its moderator forgets it', async () => {
    await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: FAKE_GUEST_UID }) });

    await expect(remove(RoomRole.Moderator)).resolves.toBe(RoomRemoval.Deleted);

    await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.toBeNull();
  });

  it('should mark the room deleted in the same commit, so nobody recreates it before the erase', async () => {
    await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: FAKE_GUEST_UID }) });

    await remove(RoomRole.Moderator);

    await expect(stored('deletedRooms/room-aaaaaaaaaaaa')).resolves.not.toBeNull();
  });

  it.each([RoomRole.Player, RoomRole.Spectator])(
    'should give up only the seat when a %s forgets it',
    async (role) => {
      await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields(), [seat]: participantFields() });

      await expect(remove(role)).resolves.toBe(RoomRemoval.Left);

      await expect(stored(seat)).resolves.toBeNull();
      await expect(stored('rooms/room-aaaaaaaaaaaa')).resolves.not.toBeNull();
    },
  );

  it('should count the leaver out while the room exists', async () => {
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields(),
      [seat]: participantFields(),
      'rooms/room-aaaaaaaaaaaa/counters/people': { count: 2, last: 'x', at: 1 },
    });

    await remove(RoomRole.Player);

    await expect(stored('rooms/room-aaaaaaaaaaaa/counters/people')).resolves.toMatchObject({
      count: 1,
    });
  });

  it('should leave a deleted room without a counter write', async () => {
    await seed({ [seat]: participantFields() });

    await expect(remove(RoomRole.Player)).resolves.toBe(RoomRemoval.Left);

    await expect(stored('rooms/room-aaaaaaaaaaaa/counters/people')).resolves.toBeNull();
  });

  it('should forget a retired room without writing anything', async () => {
    const commit = vi.spyOn(TestBed.inject(IRealtimeStore), 'commit');
    const room: ISavedRoom = {
      id: 'sprint-42-x7k2qp',
      name: 'Sprint',
      code: 'X7K2-92',
      role: RoomRole.Moderator,
      lastVisit: 1,
    };

    await expect(firstValueFrom(TestBed.inject(RoomRemovalService).remove(room))).resolves.toBe(
      RoomRemoval.Gone,
    );
    expect(commit).not.toHaveBeenCalled();
  });

  it('should say there was nothing left when the seat is already gone', async () => {
    await expect(remove(RoomRole.Player)).resolves.toBe(RoomRemoval.Gone);
  });

  it('should say there was nothing left when the room is already deleted', async () => {
    refuse();

    await expect(remove(RoomRole.Moderator)).resolves.toBe(RoomRemoval.Gone);
  });

  it('should delete nothing when this browser is another guest now', async () => {
    await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: 'someone-else' }) });
    refuse();

    await expect(remove(RoomRole.Moderator)).resolves.toBe(RoomRemoval.NotSignedIn);
  });

  it('should delete nothing when nobody is signed in', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: testBackendProviders() });

    await expect(remove(RoomRole.Moderator)).resolves.toBe(RoomRemoval.NotSignedIn);
  });

  it('should fail when the moderator is refused for any other reason', async () => {
    await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields({ moderatorUid: FAKE_GUEST_UID }) });
    refuse();

    await expect(remove(RoomRole.Moderator)).rejects.toThrow('denied');
  });

  it('should fail when the server does not confirm in time', async () => {
    vi.useFakeTimers();
    vi.spyOn(TestBed.inject(IRealtimeStore), 'commit').mockReturnValue(NEVER);

    const removal = expect(remove(RoomRole.Moderator)).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(REMOVAL_TIMEOUT_MS);

    await removal;
  });
});
