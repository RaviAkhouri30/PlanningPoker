import { type Signal, computed, linkedSignal, untracked } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { EMPTY, type Observable, map, of, pairwise, switchMap, tap, timer } from 'rxjs';
import { Ballot } from '../models/ballot.enum';
import { MatPage } from '../models/mat-page.enum';
import { type IRoomState } from '../models/i-room-state';
import { CARD_LANDING_MS } from '../models/room-messages.constants';
import { RoomView } from '../models/room-view.builder';
import { TablePhase } from '../models/table-phase.enum';

/** What the mat's pages are worked out from. */
export interface IMatPagerHost {
  readonly view: Signal<IRoomState>;
  readonly tablePhase: Signal<TablePhase>;
  /** This person votes (a player, or a moderator who votes too). */
  readonly isVoting: Signal<boolean>;
}

/**
 * The mat's pages for someone with cards to play: the round (or the results) and their cards,
 * which share the mat so the table never changes size. Each new round and each flip opens the page
 * that matters then: the cards while there is a vote to cast, the results after the flip. A first
 * vote moves the mat to the round (the moderator's Reveal) once its card has landed. In between,
 * the person moves between them as they like: changing a card doesn't move the mat, taking it back
 * returns to the cards. Built in the view model's injection context.
 */
export class MatPager {
  /** The pages on offer now, in order; one page means no pager. */
  public readonly pages = computed((): readonly MatPage[] => {
    const phase = this.host.tablePhase();
    const cards =
      this.host.isVoting() &&
      (phase === TablePhase.Voting ||
        (phase === TablePhase.Revealed && RoomView.changingAfterFlip(this.host.view())));
    return cards ? [MatPage.Round, MatPage.Cards] : [MatPage.Round];
  });

  /** The page on the mat now. */
  public readonly page = computed(() => {
    const pages = this.pages();
    const choice = this.choice();
    return pages.includes(choice) ? choice : MatPage.Round;
  });

  // linkedSignal: the choice resets to the moment's page when the round or its phase changes;
  // otherwise it stays where it was put. Angular re-runs the computation whenever anything the
  // source reads changes (a new card, a new seat), not only when the key itself does, so the key
  // is compared here.
  private readonly choice = linkedSignal<string, MatPage>({
    source: () => `${String(this.host.view().room?.round)}:${this.host.tablePhase()}`,
    computation: (key, previous) =>
      previous?.source === key ? previous.value : untracked(() => this.opening()),
  });

  private readonly ballot$ = toObservable(
    computed(() => {
      if (this.host.tablePhase() !== TablePhase.Voting) {
        return Ballot.None;
      }
      return this.voted() ? Ballot.Cast : Ballot.Waiting;
    }),
  );

  public constructor(private readonly host: IMatPagerHost) {}

  /** Shows `page` on the mat. */
  public show(page: MatPage): void {
    this.choice.set(page);
  }

  /**
   * Follows this person's vote in the open round: the first vote moves the mat to the round once
   * the card has landed, a vote taken back brings the cards back. Merged into the view's streams.
   */
  public follow(): Observable<unknown> {
    return this.ballot$.pipe(
      pairwise(),
      // switchMap: a flip or a vote taken back while a card is landing cancels the move.
      switchMap(([before, now]) => this.moveFor(before, now)),
      tap((page) => {
        this.show(page);
      }),
    );
  }

  private moveFor(before: Ballot, now: Ballot): Observable<MatPage> {
    if (before === Ballot.Waiting && now === Ballot.Cast) {
      return timer(CARD_LANDING_MS).pipe(map(() => MatPage.Round));
    }
    if (before === Ballot.Cast && now === Ballot.Waiting) {
      return of(MatPage.Cards);
    }
    // A new round or a flip: the reset of the choice has already opened the right page.
    return EMPTY;
  }

  private voted(): boolean {
    return this.host.view().myCard !== null;
  }

  /** A round opens on the cards for someone who hasn't voted yet; anything else on the round. */
  private opening(): MatPage {
    return this.host.tablePhase() === TablePhase.Voting && !this.voted()
      ? MatPage.Cards
      : MatPage.Round;
  }
}
