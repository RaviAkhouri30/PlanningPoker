import { Service, inject } from '@angular/core';
import { type Observable } from 'rxjs';
import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import {
  IRealtimeStore,
  SERVER_TIME,
  type StoreFields,
  type StoreWrite,
} from '@core/interfaces/i-realtime-store';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { RoomCounter } from '@shared/constants/usage-limits.constants';
import { type DeckType } from '@shared/enums/deck-type.enum';
import { StoryStatus } from '@shared/enums/story-status.enum';
import { type Room } from '@shared/models/room.model';
import { type Story } from '@shared/models/story.model';
import { countOut } from '@shared/services/counter-writes';

/** The room update that starts the next round, with any other room changes. */
function newRound(room: Room, change: StoreFields = {}): StoreWrite {
  return {
    kind: StoreWriteKind.Update,
    path: STORE_PATHS.room(room.id),
    fields: { ...change, round: room.round + 1, revealed: false, roundStartedAt: SERVER_TIME },
  };
}

/**
 * The room update that ends the round with no story on the table. The round still moves on, so
 * any card already played stays with a round that is never revealed: dropped, and kept secret.
 */
function endRound(room: Room): StoreWrite {
  return newRound(room, { activeStoryId: null });
}

/** @returns `endRound` when `story` is the one on the table, else nothing. */
function endRoundIfActive(room: Room, story: Story): StoreWrite[] {
  return room.activeStoryId === story.id ? [endRound(room)] : [];
}

/**
 * What only a room's moderator may write (the rules check `moderatorUid`). Every action that
 * starts a new round moves `round` on by one, so earlier votes stay with their round and nobody's
 * `votedRound` has to be cleared.
 */
@Service()
export class ModerationService {
  private readonly store = inject(IRealtimeStore);

  /** Flips the current round's cards: marks the round revealed, which unlocks its votes. */
  public reveal(room: Room, story: Story): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Set,
        path: STORE_PATHS.round(room.id, room.round),
        fields: { storyId: story.id, revealed: true, revealedAt: SERVER_TIME },
      },
      { kind: StoreWriteKind.Update, path: STORE_PATHS.room(room.id), fields: { revealed: true } },
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.story(room.id, story.id),
        fields: { rounds: story.rounds + 1 },
      },
    ]);
  }

  /** Clears the table for another vote on the same story. */
  public voteAgain(room: Room): Observable<void> {
    return this.store.commit([newRound(room)]);
  }

  /**
   * Settles a story: stores its estimate (or marks it skipped), then opens a round on `next`, or
   * clears the table to wait for "Start voting" when there is none.
   * @param estimate The accepted card, or `null` to skip the story.
   * @param next The story to start on, only when the room starts the next story automatically.
   */
  public settle(
    room: Room,
    story: Story,
    estimate: string | null,
    next: Story | null,
  ): Observable<void> {
    const status = estimate === null ? StoryStatus.Skipped : StoryStatus.Done;
    return this.store.commit([
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.story(room.id, story.id),
        fields: { status, estimate },
      },
      next === null ? endRound(room) : newRound(room, { activeStoryId: next.id }),
    ]);
  }

  /**
   * "Stop voting": cancels the round. The cards played are dropped unrevealed, the countdown
   * stops, and the story goes back to "To estimate" for a later vote.
   */
  public stop(room: Room, story: Story): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.story(room.id, story.id),
        fields: { status: StoryStatus.Pending },
      },
      endRound(room),
    ]);
  }

  /**
   * Sets a story's status by hand. Any status but "Estimated" can be set, so the estimate is
   * cleared; a story on the table leaves it, ending its round.
   */
  public setStatus(room: Room, story: Story, status: StoryStatus): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.story(room.id, story.id),
        fields: { status, estimate: null },
      },
      ...endRoundIfActive(room, story),
    ]);
  }

  /**
   * Deletes a story for good, counting it out of the room's stories; a story on the table ends its
   * round first, in the same commit.
   */
  public remove(room: Room, story: Story): Observable<void> {
    return this.store.commit([
      ...endRoundIfActive(room, story),
      { kind: StoreWriteKind.Delete, path: STORE_PATHS.story(room.id, story.id) },
      countOut(room.id, RoomCounter.Stories, story.id),
    ]);
  }

  /** "Start voting" (or a story's "Vote" button): opens a round on `story`, whatever its status. */
  public select(room: Room, story: Story): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.story(room.id, story.id),
        fields: { status: StoryStatus.Pending },
      },
      newRound(room, { activeStoryId: story.id }),
    ]);
  }

  /** Switches the deck; the round restarts, since its cards may not exist in the new deck. */
  public setDeck(room: Room, deck: DeckType): Observable<void> {
    return this.store.commit([newRound(room, { deck })]);
  }

  /** Turns auto-reveal on or off. */
  public setAutoReveal(room: Room, autoReveal: boolean): Observable<void> {
    return this.update(room, { autoReveal });
  }

  /** Turns starting the next story automatically on or off. */
  public setAutoStartNext(room: Room, autoStartNext: boolean): Observable<void> {
    return this.update(room, { autoStartNext });
  }

  /** Lets players change their card after the flip, until the estimate is settled, or not. */
  public setChangeAfterFlip(room: Room, changeAfterFlip: boolean): Observable<void> {
    return this.update(room, { changeAfterFlip });
  }

  /** Chooses whether new people join as spectators. */
  public setSpectatorsByDefault(room: Room, spectatorsByDefault: boolean): Observable<void> {
    return this.update(room, { spectatorsByDefault });
  }

  /** Starts the countdown again, which also opens voting again after time ran out. */
  public resetTimer(room: Room): Observable<void> {
    return this.update(room, { roundStartedAt: SERVER_TIME });
  }

  /** Sets how long the countdown runs; a longer one also gives the current round more time. */
  public setTimerSeconds(room: Room, timerSeconds: number): Observable<void> {
    return this.update(room, { timerSeconds });
  }

  /** Chooses whether voting closes when the countdown reaches zero. */
  public setLockOnTimeUp(room: Room, lockOnTimeUp: boolean): Observable<void> {
    return this.update(room, { lockOnTimeUp });
  }

  private update(room: Room, fields: StoreFields): Observable<void> {
    return this.store.commit([
      { kind: StoreWriteKind.Update, path: STORE_PATHS.room(room.id), fields },
    ]);
  }
}
