import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import {
  Increment,
  SERVER_TIME,
  type StoreFields,
  type StoreWrite,
} from '@core/interfaces/i-realtime-store';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { USAGE_LIMITS } from '@shared/constants/usage-limits.constants';
import { FieldReader } from './fields.util';

/** Which room-creation limit a guest has reached. */
export enum RoomLimit {
  TooSoon = 'too-soon',
  PerDay = 'per-day',
}

/** Creating a room was refused before trying: the guest has reached `limit`. */
export class RoomLimitError extends Error {
  public constructor(public readonly limit: RoomLimit) {
    super(`Room limit: ${limit}`);
    this.name = 'RoomLimitError';
  }
}

/** A guest's rooms so far (`guests/{uid}`), times in ms. */
export interface IRoomQuota {
  readonly rooms: number;
  readonly windowStartedAt: number;
  readonly lastRoomAt: number;
}

/** @returns The stored quota, or `null` when the guest has none yet. */
export function readQuota(fields: StoreFields | null): IRoomQuota | null {
  return fields === null
    ? null
    : {
        rooms: FieldReader.number(fields, 'rooms'),
        windowStartedAt: FieldReader.number(fields, 'windowStartedAt'),
        lastRoomAt: FieldReader.number(fields, 'lastRoomAt'),
      };
}

/** @returns How long ago `at` was, or `null` when it is in the future (this device's clock is behind). */
function ago(at: number, now: number): number | null {
  return now >= at ? now - at : null;
}

/**
 * The same limits as the rules, checked first so a guest gets a clear message without a refused
 * write. Only a clear "too soon" counts: when this device's clock is behind, the rules decide.
 * @returns The limit reached, or `null` to go ahead.
 */
export function roomLimitAt(quota: IRoomQuota | null, now: number): RoomLimit | null {
  if (quota === null) {
    return null;
  }
  const sinceLast = ago(quota.lastRoomAt, now);
  if (sinceLast !== null && sinceLast < USAGE_LIMITS.roomCooldownMs) {
    return RoomLimit.TooSoon;
  }
  const sinceStart = ago(quota.windowStartedAt, now);
  const full = quota.rooms >= USAGE_LIMITS.roomsPerWindow;
  return full && sinceStart !== null && sinceStart < USAGE_LIMITS.roomWindowMs
    ? RoomLimit.PerDay
    : null;
}

/**
 * @param uid The guest creating the room.
 * @param quota Their quota as read.
 * @param roomId The room being created.
 * @param newWindow Start a new day's count, which the rules allow only once the last one is a day old.
 * @returns The quota write that goes in the room's creation commit.
 */
export function quotaWrite(
  uid: string,
  quota: IRoomQuota | null,
  roomId: string,
  newWindow: boolean,
): StoreWrite {
  const path = STORE_PATHS.guest(uid);
  if (quota === null || newWindow) {
    const fields = {
      rooms: 1,
      windowStartedAt: SERVER_TIME,
      lastRoomAt: SERVER_TIME,
      lastRoomId: roomId,
    };
    return { kind: StoreWriteKind.Set, path, fields };
  }
  const fields = { rooms: new Increment(1), lastRoomAt: SERVER_TIME, lastRoomId: roomId };
  return { kind: StoreWriteKind.Update, path, fields };
}

/** @returns Whether the quota's window looks a day old on this device's clock. */
export function windowIsOver(quota: IRoomQuota | null, now: number): boolean {
  return quota !== null && now - quota.windowStartedAt >= USAGE_LIMITS.roomWindowMs;
}
