import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { isRefused } from '@shared/utils/store-error.util';
import { Injectable, computed, inject } from '@angular/core';
import {
  EMPTY,
  type Observable,
  Subject,
  catchError,
  exhaustMap,
  finalize,
  merge,
  tap,
} from 'rxjs';
import { LoggerService } from '@core/services/logger.service';
import { CLOCK } from '@core/tokens/clock.token';
import { ViewModel } from '@shared/base/view-model';
import { BACKUP_MESSAGES } from '@shared/constants/backup-messages.constants';
import { roomCommands } from '@shared/constants/routes.constants';
import { RoomRole } from '@shared/enums/room-role.enum';
import { ToastTone } from '@shared/enums/toast-tone.enum';
import { type ISavedRoom } from '@shared/interfaces/i-saved-room';
import { LocalProfileService } from '@shared/services/local-profile.service';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { type IBackupResult, RoomBackupService } from '@shared/services/room-backup.service';
import { ToastService } from '@shared/services/toast.service';
import { backupNotice } from '@shared/utils/backup-notice.util';
import { firstNameOf } from '@shared/utils/display.util';
import { isCurrentRoomId } from '@shared/utils/room-id.util';
import { timeAgo } from '@shared/utils/time-ago.util';
import { type IRoomCard } from '../models/i-room-card';
import {
  MY_ROOMS_MESSAGES,
  REMOVAL_MESSAGES,
  ROLE_LABELS,
} from '../models/my-rooms-messages.constants';
import { type RoomRemoval } from '../models/room-removal.enum';
import { RoomRemovalService } from '../services/room-removal.service';

/** What My rooms needs besides the list. */
export interface IMyRoomsState {
  /** The moment "Opened …" is measured from. */
  readonly now: number;
  /** A backup is being made, so the backup buttons wait. */
  readonly backingUp: boolean;
  /** The room waiting on "Forget room?" to be confirmed, if any. */
  readonly forgetting: string | null;
  /** A room is being deleted or left, so Forget waits. */
  readonly removing: boolean;
  /** The last room that came off the list without its data being deleted, by name, if any. */
  readonly notDeleted: string | null;
}

const IDLE: IMyRoomsState = {
  now: 0,
  backingUp: false,
  forgetting: null,
  removing: false,
  notDeleted: null,
};

/**
 * My rooms: the rooms this browser has been in, from `MyRoomsService`, as cards to open, back up
 * or forget. The list is local to the browser; a backup reads the rooms themselves, and forgetting
 * one deletes it (its moderator) or leaves it (anyone else).
 */
@Injectable()
export class MyRoomsViewModel extends ViewModel<IMyRoomsState> {
  /** The rooms, most recently opened first. */
  public readonly cards = computed(() => {
    const now = this.data()?.now ?? 0;
    return this.myRooms.rooms().map((room) => MyRoomsViewModel.card(room, now));
  });

  /** "Welcome back, Maya" when this browser knows the name, else "My rooms". */
  public readonly title = computed(() => {
    const first = firstNameOf(this.profiles.profile()?.name ?? '');
    return first ? MY_ROOMS_MESSAGES.welcomePrefix + first : MY_ROOMS_MESSAGES.title;
  });

  /** "room" or "rooms", after the count above the list. */
  public readonly countLabel = computed(() =>
    this.cards().length === 1 ? MY_ROOMS_MESSAGES.oneRoom : MY_ROOMS_MESSAGES.manyRooms,
  );

  /** A backup is being made. */
  public readonly backingUp = computed(() => this.data()?.backingUp === true);

  /** The room the guest asked to forget, while they confirm; `null` otherwise. */
  public readonly forgetting = computed(() => {
    const roomId = this.data()?.forgetting ?? null;
    return this.cards().find((card) => card.id === roomId) ?? null;
  });

  /** A room is being deleted or left. */
  public readonly removing = computed(() => this.data()?.removing === true);

  /** The room that came off the list without its data being deleted, by name; else `null`. */
  public readonly notDeleted = computed(() => this.data()?.notDeleted ?? null);

  // Read lazily by the computeds above, so declaring them after is safe.
  private readonly myRooms = inject(MyRoomsService);
  private readonly profiles = inject(LocalProfileService);
  private readonly toast = inject(ToastService);
  private readonly backup = inject(RoomBackupService);
  private readonly removal = inject(RoomRemovalService);
  private readonly logger = inject(LoggerService);
  private readonly backups = new Subject<readonly string[]>();
  private readonly removals = new Subject<ISavedRoom>();

  public constructor() {
    super();
    this.setData({ ...IDLE, now: inject(CLOCK).now() });
  }

  private static card(room: ISavedRoom, now: number): IRoomCard {
    const retired = !isCurrentRoomId(room.id);
    return {
      id: room.id,
      name: room.name || MY_ROOMS_MESSAGES.untitled,
      code: room.code,
      isModerator: room.role === RoomRole.Moderator,
      roleLabel: ROLE_LABELS.get(room.role) ?? '',
      visitLabel: retired
        ? MY_ROOMS_MESSAGES.retired
        : MY_ROOMS_MESSAGES.openedPrefix + timeAgo(room.lastVisit, now),
      retired,
      open: roomCommands(room.id),
    };
  }

  /** Saves one room as a CSV file. */
  public backUp(roomId: string): void {
    this.backups.next([roomId]);
  }

  /** Saves every room on the list in one CSV file. */
  public backUpAll(): void {
    // Retired rooms can't be read any more (ADR-0017), so they would fail the whole backup.
    this.backups.next(
      this.myRooms
        .rooms()
        .map((room) => room.id)
        .filter(isCurrentRoomId),
    );
  }

  /** Asks "Forget room?" first: a guest has no account to bring the room back from. */
  public askToForget(roomId: string): void {
    this.patch({ forgetting: roomId });
  }

  /** Keeps the room: the guest backed out of "Forget room?". */
  public keepRoom(): void {
    this.patch({ forgetting: null });
  }

  /** Deletes (or leaves) the room waiting on "Forget room?", then takes it off the list. */
  public confirmForget(): void {
    const roomId = this.data()?.forgetting ?? null;
    this.patch({ forgetting: null });
    const room = this.myRooms.rooms().find((saved) => saved.id === roomId);
    if (room !== undefined) {
      this.removals.next(room);
    }
  }

  protected override attachCommandHandler(): Observable<unknown> {
    return merge(
      // exhaustMap: a second click while a file is being made is ignored, not queued.
      this.backups.pipe(exhaustMap((roomIds) => this.download(roomIds))),
      // exhaustMap here too: the Forget buttons wait, so nothing is dropped.
      this.removals.pipe(exhaustMap((room) => this.remove(room))),
    );
  }

  /** The room stays on the list until the server confirms, so a failure can be tried again. */
  private remove(room: ISavedRoom): Observable<RoomRemoval> {
    this.patch({ removing: true, notDeleted: null });
    return this.removal.remove(room).pipe(
      tap((removal) => {
        this.myRooms.forget(room.id);
        this.report(room, removal);
      }),
      catchError((error: unknown) => {
        this.logger.error('Forgetting a room', error);
        const message = isRefused(error)
          ? USAGE_MESSAGES.pausedShort
          : MY_ROOMS_MESSAGES.forgetFailed;
        this.toast.show(message, ToastTone.Error);
        return EMPTY;
      }),
      finalize(() => {
        this.patch({ removing: false });
      }),
    );
  }

  private report(room: ISavedRoom, removal: RoomRemoval): void {
    const message = REMOVAL_MESSAGES.get(removal);
    if (message === undefined) {
      this.patch({ notDeleted: room.name || MY_ROOMS_MESSAGES.untitled });
    } else {
      this.toast.show(message, ToastTone.Success);
    }
  }

  private download(roomIds: readonly string[]): Observable<IBackupResult> {
    this.setBusy(true);
    return this.backup.download(roomIds).pipe(
      tap((result) => {
        this.toast.show(backupNotice(result), ToastTone.Success);
      }),
      catchError((error: unknown) => {
        this.logger.error('Backing up rooms', error);
        this.toast.show(BACKUP_MESSAGES.failed, ToastTone.Error);
        return EMPTY;
      }),
      finalize(() => {
        this.setBusy(false);
      }),
    );
  }

  private setBusy(backingUp: boolean): void {
    this.patch({ backingUp });
  }

  private patch(change: Partial<IMyRoomsState>): void {
    this.updateData((current) => ({ ...(current ?? IDLE), ...change }));
  }
}
