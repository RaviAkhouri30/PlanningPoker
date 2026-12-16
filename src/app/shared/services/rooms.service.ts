import { Service, inject } from '@angular/core';
import { type Observable, defer, map, retry, switchMap, take, throwError } from 'rxjs';
import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import {
  IRealtimeStore,
  SERVER_TIME,
  type StoreFields,
  type StoreWrite,
} from '@core/interfaces/i-realtime-store';
import { CLOCK } from '@core/tokens/clock.token';
import { RANDOM } from '@core/tokens/random.token';
import { DEFAULT_ROOM_NAME, ROOM_CREATE_ATTEMPTS } from '@shared/constants/room.constants';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { RoomCounter } from '@shared/constants/usage-limits.constants';
import { type ISeatProfile } from '@shared/interfaces/i-seat-profile';
import { Room } from '@shared/models/room.model';
import { FieldReader } from '@shared/utils/fields.util';
import { createRoomCode, createRoomId } from '@shared/utils/room-id.util';
import {
  type IRoomQuota,
  RoomLimitError,
  quotaWrite,
  readQuota,
  roomLimitAt,
  windowIsOver,
} from '@shared/utils/room-quota.util';
import { countIn } from './counter-writes';
import { participantFields } from './participant-fields';
import { RoomDefaultsService } from './room-defaults.service';

/** A room to create, and its moderator's seat. */
export interface INewRoom {
  /** The room's name; `Planning poker` when empty. */
  readonly name: string;
  readonly moderatorUid: string;
  readonly moderator: ISeatProfile;
}

/**
 * Rooms and their codes (`rooms/{roomId}`, `roomCodes/{code}`). Shared by the landing page (create,
 * find by code), the join form (preview) and the room itself (ADR-0011).
 */
@Service()
export class RoomsService {
  private readonly store = inject(IRealtimeStore);
  private readonly random = inject(RANDOM);
  private readonly clock = inject(CLOCK);
  private readonly defaults = inject(RoomDefaultsService);

  /**
   * @param roomId The room.
   * @returns The room after every change, or `null` when there is none.
   */
  public watch(roomId: string): Observable<Room | null> {
    return this.store
      .watchDocument(STORE_PATHS.room(roomId))
      .pipe(map((fields) => (fields === null ? null : new Room(roomId, fields))));
  }

  /**
   * Creates the room, its code and the moderator's seat in one commit, counted against the
   * moderator's room limit (ADR-0015). The room starts with the settings this browser's moderator
   * last chose (`RoomDefaultsService`).
   * @param room What to create.
   * @returns The new room's id, once; a `RoomLimitError` when the guest has reached a limit.
   */
  public create(room: INewRoom): Observable<string> {
    return this.store.watchDocument(STORE_PATHS.guest(room.moderatorUid)).pipe(
      take(1),
      map(readQuota),
      // take(1): one quota read, so switchMap only ever follows one creation.
      switchMap((quota) => {
        const limit = roomLimitAt(quota, this.clock.now());
        return limit === null
          ? this.createWithin(quota, room)
          : throwError(() => new RoomLimitError(limit));
      }),
    );
  }

  /**
   * Deletes the room for everyone; only its moderator may. The `eraseDeletedRoom` function then
   * erases its people, stories, votes and code (ADR-0014).
   * @returns Completes once stored.
   */
  public delete(roomId: string): Observable<void> {
    return this.store.commit([
      { kind: StoreWriteKind.Delete, path: STORE_PATHS.room(roomId) },
      // The rules need it: nobody may create the room again until it is erased (ADR-0016).
      {
        kind: StoreWriteKind.Set,
        path: STORE_PATHS.deletedRoom(roomId),
        fields: { deletedAt: SERVER_TIME },
      },
    ]);
  }

  /**
   * @param code A normalised room code, e.g. `X7K2-92QP`.
   * @returns The id of the room with that code, or `null`; once.
   */
  public findRoomId(code: string): Observable<string | null> {
    return this.store.watchDocument(STORE_PATHS.roomCode(code)).pipe(
      take(1),
      map((fields) => (fields === null ? null : FieldReader.textOrNull(fields, 'roomId'))),
    );
  }

  private createWithin(quota: IRoomQuota | null, room: INewRoom): Observable<string> {
    let attempt = 0;
    // defer: a retry draws a new id and code, in case the random code was already taken.
    return defer(() => {
      const name = room.name.trim() || DEFAULT_ROOM_NAME;
      const roomId = createRoomId(name, this.random);
      const code = createRoomCode(this.random);
      // Only the first try starts a new day's count: if this device's clock runs fast, the rules
      // refuse it and the retry counts on in the current day instead.
      const newWindow = attempt === 0 && windowIsOver(quota, this.clock.now());
      attempt += 1;
      const writes = [
        ...this.creationWrites(roomId, code, name, room),
        quotaWrite(room.moderatorUid, quota, roomId, newWindow),
      ];
      return this.store.commit(writes).pipe(map(() => roomId));
    }).pipe(retry(ROOM_CREATE_ATTEMPTS - 1));
  }

  private creationWrites(roomId: string, code: string, name: string, room: INewRoom): StoreWrite[] {
    return [
      {
        kind: StoreWriteKind.Set,
        path: STORE_PATHS.room(roomId),
        fields: {
          name,
          code,
          moderatorUid: room.moderatorUid,
          moderatorName: room.moderator.displayName,
          // The settings this browser's moderator last chose.
          ...this.settingFields(),
          activeStoryId: null,
          round: 1,
          revealed: false,
          roundStartedAt: SERVER_TIME,
          createdAt: SERVER_TIME,
        },
      },
      { kind: StoreWriteKind.Set, path: STORE_PATHS.roomCode(code), fields: { roomId } },
      {
        kind: StoreWriteKind.Set,
        path: STORE_PATHS.participant(roomId, room.moderatorUid),
        fields: participantFields(room.moderator),
      },
      countIn(roomId, RoomCounter.People, room.moderatorUid),
    ];
  }

  /** The room fields among the saved settings ("I vote too" belongs to the seat, not the room). */
  private settingFields(): StoreFields {
    const saved = this.defaults.read();
    return {
      deck: saved.deck,
      autoReveal: saved.autoReveal,
      autoStartNext: saved.autoStartNext,
      spectatorsByDefault: saved.spectatorsByDefault,
      timerSeconds: saved.timerSeconds,
      lockOnTimeUp: saved.lockOnTimeUp,
      changeAfterFlip: saved.changeAfterFlip,
    };
  }
}
