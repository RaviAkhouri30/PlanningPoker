import { type Signal, computed, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { type Story } from '@shared/models/story.model';
import { type Observable, concat, filter, map, of, pairwise, switchMap, tap, timer } from 'rxjs';
import { type IRoomState } from '../models/i-room-state';
import { CELEBRATION_MS } from '../models/room-messages.constants';

/** A story that has just been given its estimate. */
export interface ISettledStory {
  readonly title: string;
  readonly estimate: string;
}

/** What the celebration watches. */
export interface ISettleCelebrationHost {
  readonly view: Signal<IRoomState>;
}

/** The first story in `now` that `before` knew without an estimate, now with one. */
function newlySettled(before: readonly Story[], now: readonly Story[]): ISettledStory | null {
  const waiting = new Set(before.filter((story) => story.estimate === null).map(({ id }) => id));
  const story = now.find(({ id, estimate }) => estimate !== null && waiting.has(id));
  return story?.estimate ? { title: story.title, estimate: story.estimate } : null;
}

/**
 * Celebrates each estimate settled while this page is open, for everyone in the room: the story
 * shows on the mat for a moment, then the room carries on. Stories that arrive already estimated
 * (opening the room, a new story list) are not news, so only a known story changing counts. Built
 * in the view model's injection context.
 */
export class SettleCelebration {
  /** The story being celebrated now, or `null`. */
  public readonly settled: Signal<ISettledStory | null>;

  private readonly current = signal<ISettledStory | null>(null);
  private readonly stories$: Observable<readonly Story[]>;

  public constructor(host: ISettleCelebrationHost) {
    this.settled = this.current.asReadonly();
    this.stories$ = toObservable(computed(() => host.view().stories));
  }

  /** Watches the stories and celebrates each new estimate. Merged into the view's streams. */
  public follow(): Observable<unknown> {
    return this.stories$.pipe(
      pairwise(),
      map(([before, now]) => newlySettled(before, now)),
      filter((story): story is ISettledStory => story !== null),
      // switchMap: an estimate settled while another is showing takes its place.
      switchMap((story) => concat(of(story), timer(CELEBRATION_MS).pipe(map(() => null)))),
      tap((story) => {
        this.current.set(story);
      }),
    );
  }
}
