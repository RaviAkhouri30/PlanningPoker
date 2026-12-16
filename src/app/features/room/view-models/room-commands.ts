import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { EMPTY, type Observable, catchError, tap } from 'rxjs';
import { IClipboardService } from '@core/interfaces/i-clipboard-service';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { BACKUP_MESSAGES } from '@shared/constants/backup-messages.constants';
import { LIMITS } from '@shared/constants/limits.constants';
import { MY_ROOMS_COMMANDS } from '@shared/constants/routes.constants';
import { TIMER_LIMITS } from '@shared/constants/timer.constants';
import { type DeckType } from '@shared/enums/deck-type.enum';
import { ParticipantRole } from '@shared/enums/participant-role.enum';
import { ToastTone } from '@shared/enums/toast-tone.enum';
import { type Room } from '@shared/models/room.model';
import { ParticipantsService } from '@shared/services/participants.service';
import { RoomBackupService } from '@shared/services/room-backup.service';
import { ToastService } from '@shared/services/toast.service';
import { backupNotice } from '@shared/utils/backup-notice.util';
import { RoomDefaultsService } from '@shared/services/room-defaults.service';
import { type IRoomDefaults } from '@shared/interfaces/i-room-defaults';
import { type IRoomState } from '../models/i-room-state';
import { ROOM_MESSAGES } from '../models/room-messages.constants';
import { RoomView } from '../models/room-view.builder';
import { ModerationService } from '../services/moderation.service';
import { VotesService } from '../services/votes.service';
import { moderatedAction } from './moderated-action';
import { VotePacer } from './vote-pacer';
import { type IRoomAction } from './room.view-model';

/** What the commands read from and write to. */
export interface IRoomCommandHost {
  readonly roomId: string;
  readonly view: () => IRoomState;
  patch(change: Partial<IRoomState>): void;
}

/**
 * Every write the room page offers. Each checks the current state, then queues one action, so
 * a stale click (the round moved on) does nothing. Built in the view model's injection context.
 */
export class RoomCommands {
  private readonly votes = inject(VotesService);
  private readonly router = inject(Router);
  private readonly pacer = new VotePacer();
  private readonly moderation = inject(ModerationService);
  private readonly participants = inject(ParticipantsService);
  private readonly clipboard = inject(IClipboardService);
  private readonly toast = inject(ToastService);
  private readonly origin = inject(APP_ORIGIN);
  private readonly backup = inject(RoomBackupService);
  private readonly logger = inject(LoggerService);
  private readonly defaults = inject(RoomDefaultsService);

  /**
   * @param host The view model.
   * @param queue Runs an action after the ones before it.
   */
  public constructor(
    private readonly host: IRoomCommandHost,
    private readonly queue: (action: IRoomAction) => void,
  ) {}

  /**
   * Plays `card`, or takes the vote back when it's the card already played. Paced inside the
   * queue, so quick card changes reach the server in order, a second apart (ADR-0017). What a tap
   * means is decided when its turn comes, against the vote as it then stands: a tap made while an
   * earlier one waited still toggles the right way.
   */
  public pick(card: string): void {
    if (this.canVote(card)) {
      this.queue({ label: 'Voting', run: () => this.pacer.pace(() => this.vote(card)) });
    }
  }

  /** Flips the cards. */
  public reveal(): void {
    this.moderate('Revealing', (room, state) => {
      const story = RoomView.activeStory(state);
      return story === null || room.revealed ? EMPTY : this.moderation.reveal(room, story);
    });
  }

  /** Clears the table for another vote on the same story. */
  public voteAgain(): void {
    this.moderate('Starting a new round', (room) => this.moderation.voteAgain(room));
  }

  /**
   * Accepts `estimate` (a card, or a value the moderator typed) as the story's estimate. The next
   * story starts only when the room starts it automatically. Checked here as well as in the
   * rules: blank or too long is ignored.
   */
  public accept(estimate: string): void {
    const value = estimate.trim();
    if (value !== '' && value.length <= LIMITS.estimate) {
      this.settle(value);
    }
  }

  /** Skips the current story. */
  public skip(): void {
    this.settle(null);
  }

  /** Switches the deck. */
  public setDeck(deck: DeckType): void {
    this.moderate('Switching the deck', (room) => {
      this.remember({ deck });
      return room.deckType === deck ? EMPTY : this.moderation.setDeck(room, deck);
    });
  }

  /** Turns auto-reveal on or off. */
  public toggleAutoReveal(): void {
    this.moderate('Changing auto-reveal', (room) => {
      this.remember({ autoReveal: !room.autoReveal });
      return this.moderation.setAutoReveal(room, !room.autoReveal);
    });
  }

  /** Turns starting the next story automatically, once one is settled, on or off. */
  public toggleAutoStartNext(): void {
    this.moderate('Changing auto-start', (room) => {
      this.remember({ autoStartNext: !room.autoStartNext });
      return this.moderation.setAutoStartNext(room, !room.autoStartNext);
    });
  }

  /** Lets players change their card after the flip, until the estimate is settled, or not. */
  public toggleChangeAfterFlip(): void {
    this.moderate('Changing whether votes can change after the flip', (room) => {
      this.remember({ changeAfterFlip: !room.changeAfterFlip });
      return this.moderation.setChangeAfterFlip(room, !room.changeAfterFlip);
    });
  }

  /**
   * The moderator votes too, or only facilitates: as a spectator they don't vote, so auto-reveal
   * waits for the players alone.
   */
  public toggleVoting(): void {
    this.moderate('Changing how you take part', (room, state) => {
      const me = RoomView.me(state);
      if (me === null) {
        return EMPTY;
      }
      const role = me.isPlayer ? ParticipantRole.Spectator : ParticipantRole.Player;
      this.remember({ moderatorVotes: !me.isPlayer });
      return this.participants.setRole(room.id, me.uid, role);
    });
  }

  /** Chooses whether new people join as spectators. */
  public toggleSpectatorsByDefault(): void {
    this.moderate('Changing the join role', (room) => {
      this.remember({ spectatorsByDefault: !room.spectatorsByDefault });
      return this.moderation.setSpectatorsByDefault(room, !room.spectatorsByDefault);
    });
  }

  /** Starts the countdown again (and opens voting again after time ran out). */
  public resetTimer(): void {
    this.moderate('Resetting the timer', (room) => this.moderation.resetTimer(room));
  }

  /** Sets how long the countdown runs, kept within `TIMER_LIMITS`. */
  public setTimerSeconds(seconds: number): void {
    const timerSeconds = Math.min(
      TIMER_LIMITS.maxSeconds,
      Math.max(TIMER_LIMITS.minSeconds, Math.round(seconds)),
    );
    this.moderate('Changing the countdown', (room) => {
      this.remember({ timerSeconds });
      return room.timerSeconds === timerSeconds
        ? EMPTY
        : this.moderation.setTimerSeconds(room, timerSeconds);
    });
  }

  /** Turns the lock at zero on or off. */
  public toggleLockOnTimeUp(): void {
    this.moderate('Changing the lock at time up', (room) => {
      this.remember({ lockOnTimeUp: !room.lockOnTimeUp });
      return this.moderation.setLockOnTimeUp(room, !room.lockOnTimeUp);
    });
  }

  /** Opens or closes the invite dialog. */
  public setInviteOpen(inviteOpen: boolean): void {
    this.host.patch({ inviteOpen });
  }

  /** Goes to My rooms, to switch to another room. */
  public openMyRooms(): void {
    void this.router.navigate(MY_ROOMS_COMMANDS);
  }

  /** Opens or closes the moderator's Room settings sheet. */
  public setSettingsOpen(settingsOpen: boolean): void {
    this.host.patch({ settingsOpen });
  }

  /** Copies the room's link. */
  public copyLink(): void {
    const url = `${this.origin}/r/${this.host.roomId}`;
    this.queue({
      label: 'Copying the link',
      run: () =>
        this.clipboard.copy(url).pipe(
          tap({
            next: () => {
              this.toast.show(ROOM_MESSAGES.linkCopied, ToastTone.Success);
            },
            error: () => {
              this.toast.show(ROOM_MESSAGES.copyFailed, ToastTone.Error);
            },
          }),
        ),
    });
  }

  /**
   * Saves the room's stories, estimates and last votes as a CSV file. Queued like a write so it
   * reads the room after any write already asked for; it only reads, so it is quick.
   */
  public downloadCsv(): void {
    this.queue({
      label: 'Backing up the room',
      run: () =>
        this.backup.download([this.host.roomId]).pipe(
          tap((result) => {
            this.toast.show(backupNotice(result), ToastTone.Success);
          }),
          // Handled here, not by the queue, so the toast says what failed.
          catchError((error: unknown) => {
            this.logger.error('Backing up the room', error);
            this.toast.show(BACKUP_MESSAGES.failed, ToastTone.Error);
            return EMPTY;
          }),
        ),
    });
  }

  private settle(card: string | null): void {
    this.moderate(card === null ? 'Skipping a story' : 'Accepting an estimate', (room, state) => {
      const story = RoomView.activeStory(state);
      return story === null
        ? EMPTY
        : this.moderation.settle(room, story, card, RoomView.autoStartAfter(state));
    });
  }

  /** Remembers a room setting in this browser, so the moderator's next room starts with it. */
  private remember(change: Partial<IRoomDefaults>): void {
    this.defaults.remember(change);
  }

  /** Queues a moderator-only write, reading the state when it runs, not when it was clicked. */
  private moderate(
    label: string,
    write: (room: Room, state: IRoomState) => Observable<unknown>,
  ): void {
    this.queue(moderatedAction(this.host, label, write));
  }

  /** Before the flip, or after it when this person may still change their card. */
  private canVote(card: string): boolean {
    const state = this.host.view();
    const room = state.room;
    return (
      room !== null &&
      RoomView.activeStory(state) !== null &&
      room.deck.has(card) &&
      (!room.revealed || RoomView.changingAfterFlip(state))
    );
  }

  private vote(card: string): Observable<void> {
    const state = this.host.view();
    const room = state.room;
    if (room === null || !this.canVote(card)) {
      return EMPTY;
    }
    if (state.myCard !== card) {
      return this.votes.cast(room.id, room.round, state.uid, card);
    }
    // Playing your card again takes it back, but only before the flip: after it, a vote can
    // change and never disappear (the rules refuse it).
    return room.revealed ? EMPTY : this.votes.retract(room.id, room.round, state.uid);
  }
}
