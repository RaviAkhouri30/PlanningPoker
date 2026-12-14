import { EMPTY, type Observable } from 'rxjs';
import { type Room } from '@shared/models/room.model';
import { type IRoomState } from '../models/i-room-state';
import { type IRoomAction } from './room.view-model';

/** What a moderator write reads the room from. */
export interface IModeratedHost {
  readonly view: () => IRoomState;
}

/**
 * @param label What the write does, for the log.
 * @param write Builds the write from the room as it is when the action runs, not when it was
 *   clicked, so a stale click (the round moved on) does nothing.
 * @returns An action that writes only when this person moderates the room (the rules check it
 *   too), else does nothing.
 */
export function moderatedAction(
  host: IModeratedHost,
  label: string,
  write: (room: Room, state: IRoomState) => Observable<unknown>,
): IRoomAction {
  return {
    label,
    run: () => {
      const state = host.view();
      const room = state.room;
      return room?.isModeratedBy(state.uid) === true ? write(room, state) : EMPTY;
    },
  };
}
