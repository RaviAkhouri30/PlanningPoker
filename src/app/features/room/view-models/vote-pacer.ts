import { inject } from '@angular/core';
import { type Observable, defer, finalize, of, switchMap, timer } from 'rxjs';
import { CLOCK } from '@core/tokens/clock.token';
import { VOTE_GAP_MS } from '@shared/constants/room.constants';

/**
 * Spaces this person's vote writes. The rules allow one change to a seat a second, and every vote
 * or vote taken back changes the seat (ADR-0017): a card changed quickly waits its turn instead of
 * being refused. Built in the view model's injection context.
 */
export class VotePacer {
  private readonly clock = inject(CLOCK);
  private lastWriteAt = Number.NEGATIVE_INFINITY;

  /**
   * @param write The vote write.
   * @returns `write`, started no sooner than `VOTE_GAP_MS` after the previous one ended.
   */
  public pace<T>(write: () => Observable<T>): Observable<T> {
    return defer(() => {
      const wait = this.lastWriteAt + VOTE_GAP_MS - this.clock.now();
      // No timer when there is nothing to wait for: the first vote goes out at once.
      return wait > 0 ? timer(wait) : of(0);
    }).pipe(
      // switchMap: the timer emits once, so there is only ever one write to start.
      switchMap(() => write()),
      // Measured from the end of the write: the server stamped it no later than that.
      finalize(() => {
        this.lastWriteAt = this.clock.now();
      }),
    );
  }
}
