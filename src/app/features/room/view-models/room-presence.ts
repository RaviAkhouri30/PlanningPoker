import { inject } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import {
  EMPTY,
  type Observable,
  catchError,
  distinctUntilChanged,
  exhaustMap,
  filter,
  map,
  merge,
  switchMap,
  timer,
} from 'rxjs';
import { CLOCK } from '@core/tokens/clock.token';
import { PAGE_HIDDEN } from '@core/tokens/page-hide.token';
import { PAGE_VISIBLE } from '@core/tokens/page-visible.token';
import { HEARTBEAT_INTERVAL_MS } from '@shared/constants/room.constants';
import { ParticipantsService } from '@shared/services/participants.service';
import { type IRoomState } from '../models/i-room-state';

/**
 * Keeps this person's seat honest for the others: a heartbeat while the tab is on screen, a
 * "gone" mark as the tab closes or leaves the room (so the seat shows as away at once, not after
 * the missed heartbeats), and the mark cleared when they're back. Presence writes never show an
 * error: a missed one only makes a seat look away for a while. Built in the view model's
 * injection context.
 */
export class RoomPresence {
  private readonly participants = inject(ParticipantsService);
  private readonly clock = inject(CLOCK);
  private readonly visible = inject(PAGE_VISIBLE);
  private readonly hidden = inject(PAGE_HIDDEN);
  private readonly router = inject(Router);

  public constructor(private readonly roomId: string) {}

  /**
   * @param uid This person.
   * @param changes The room's state after every change, to see this person's own seat.
   * @returns The presence writes, for the view model to merge in.
   */
  public keep(uid: string, changes: Observable<IRoomState>): Observable<unknown> {
    return merge(this.heartbeat(uid), this.leaving(uid), this.back(uid, changes));
  }

  /**
   * Beats once a minute while the tab is on screen. A hidden tab stays quiet, so a room left open
   * in the background costs nothing, and after a while its seat shows as away, which it is.
   * Coming back picks the minute up where it was: at once if it has passed, so the seat is back
   * soon, but never more often, so switching tabs back and forth doesn't add writes.
   */
  private heartbeat(uid: string): Observable<unknown> {
    // Joining has just stamped the seat, so the first beat is a full interval away.
    let lastBeat = this.clock.now();
    return this.visible.pipe(
      distinctUntilChanged(),
      // switchMap: hiding the tab cancels the beat, showing it starts a new one.
      switchMap((visible) => {
        const wait = Math.max(0, lastBeat + HEARTBEAT_INTERVAL_MS - this.clock.now());
        return visible ? timer(wait, HEARTBEAT_INTERVAL_MS) : EMPTY;
      }),
      // exhaustMap: a slow write is never stacked behind another.
      exhaustMap(() => {
        lastBeat = this.clock.now();
        return this.quietly(this.participants.heartbeat(this.roomId, uid));
      }),
    );
  }

  /** Marks the seat gone as the page goes away or the app navigates off the room. */
  private leaving(uid: string): Observable<unknown> {
    const leavesRoom = this.router.events.pipe(filter((event) => event instanceof NavigationStart));
    return merge(this.hidden, leavesRoom).pipe(
      // exhaustMap: one mark is enough; a second event while it's on its way adds nothing.
      exhaustMap(() => this.quietly(this.participants.markLeft(this.roomId, uid))),
    );
  }

  /** Clears the mark whenever this open room sees it: a reload, or another tab that closed. */
  private back(uid: string, changes: Observable<IRoomState>): Observable<unknown> {
    return changes.pipe(
      map((state) => state.people.find((person) => person.uid === uid)?.leftAt ?? null),
      map((leftAt) => leftAt !== null),
      distinctUntilChanged(),
      filter((gone) => gone),
      // exhaustMap: the clearing write is in flight; the next snapshot shows it done.
      exhaustMap(() => this.quietly(this.participants.markBack(this.roomId, uid))),
    );
  }

  private quietly(write: Observable<void>): Observable<void> {
    return write.pipe(catchError(() => EMPTY));
  }
}
