import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import { Increment, SERVER_TIME, type StoreWrite } from '@core/interfaces/i-realtime-store';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { type RoomCounter } from '@shared/constants/usage-limits.constants';

/**
 * The counter write that goes with adding or removing one person or story, in the same commit.
 * The rules check it: `last` names what changed and `at` proves it was written in this commit.
 * A merge, so a room from before the counters starts one at the first change.
 */
function counterWrite(roomId: string, counter: RoomCounter, id: string, by: number): StoreWrite {
  return {
    kind: StoreWriteKind.Merge,
    path: STORE_PATHS.counter(roomId, counter),
    fields: { count: new Increment(by), last: id, at: SERVER_TIME },
  };
}

/** @returns The write that counts `id` in. */
export function countIn(roomId: string, counter: RoomCounter, id: string): StoreWrite {
  return counterWrite(roomId, counter, id, 1);
}

/** @returns The write that counts `id` out. */
export function countOut(roomId: string, counter: RoomCounter, id: string): StoreWrite {
  return counterWrite(roomId, counter, id, -1);
}
