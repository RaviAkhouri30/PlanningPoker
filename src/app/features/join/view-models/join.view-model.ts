import { Injectable, type Signal, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  EMPTY,
  type Observable,
  Subject,
  catchError,
  combineLatest,
  defer,
  exhaustMap,
  finalize,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { CLOCK } from '@core/tokens/clock.token';
import { RANDOM } from '@core/tokens/random.token';
import { ViewModel } from '@shared/base/view-model';
import { ONLINE_WINDOW_MS } from '@shared/constants/room.constants';
import { animalAt } from '@shared/constants/animals.constants';
import { LIMITS } from '@shared/constants/limits.constants';
import { AVATAR_PALETTE } from '@shared/constants/palette.constants';
import {
  ROOM_ID_PARAM,
  ROOM_ROUTE_SEGMENT,
  roomCommands,
} from '@shared/constants/routes.constants';
import { type Animal } from '@shared/enums/animal.enum';
import { ParticipantRole } from '@shared/enums/participant-role.enum';
import { ToastTone } from '@shared/enums/toast-tone.enum';
import { type ISeatProfile } from '@shared/interfaces/i-seat-profile';
import { type Participant } from '@shared/models/participant.model';
import { type Room } from '@shared/models/room.model';
import { GuestSessionService } from '@shared/services/guest-session.service';
import { LocalProfileService } from '@shared/services/local-profile.service';
import { ParticipantsService } from '@shared/services/participants.service';
import { RoomsService } from '@shared/services/rooms.service';
import { TermsService } from '@shared/services/terms.service';
import { ToastService } from '@shared/services/toast.service';
import { firstNameOf } from '@shared/utils/display.util';
import { isCurrentRoomId } from '@shared/utils/room-id.util';
import { isRefused } from '@shared/utils/store-error.util';
import { USAGE_LIMITS } from '@shared/constants/usage-limits.constants';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { mustBeAccepted } from '@shared/validators/accepted.validator';
import { TextValidators } from '@shared/validators/text.validators';
import { type IJoinState, JoinStatus, type JoinTab, LOADING_JOIN } from '../models/i-join-state';
import { JOIN_MESSAGES } from '../models/join-messages.constants';

/**
 * The join form behind a room's link: asks for the terms once, shows the room, then seats the visitor as a guest with
 * the name, colour, avatar and role they pick, and opens the room.
 */
@Injectable()
export class JoinViewModel extends ViewModel<IJoinState> {
  /** The room in the link. */
  public readonly roomId: string =
    inject(ActivatedRoute).snapshot.paramMap.get(ROOM_ID_PARAM) ?? '';

  /**
   * Name, colour, role and avatar. The name and avatar start as this browser last used them; a
   * first visit gets a random animal.
   */
  public readonly form = new FormGroup({
    name: new FormControl(inject(LocalProfileService).profile()?.name ?? '', {
      nonNullable: true,
      validators: [TextValidators.notBlank, TextValidators.maxTrimmed(LIMITS.displayName)],
    }),
    colour: new FormControl(0, { nonNullable: true }),
    role: new FormControl(ParticipantRole.Player, { nonNullable: true }),
    avatar: new FormControl<Animal>(
      inject(LocalProfileService).profile()?.avatar ?? animalAt(inject(RANDOM)()),
      { nonNullable: true },
    ),
  });

  /** The accepted terms, asked before anything loads: loading the room signs the visitor in. */
  public readonly termsControl = new FormControl(false, {
    nonNullable: true,
    validators: [mustBeAccepted],
  });

  /** This browser accepted an older version of the terms: the step says they changed. */
  public readonly termsUpdated = inject(TermsService).outdated;

  /** The page's state, never undefined. */
  public readonly view = computed(() => this.data() ?? LOADING_JOIN);

  /**
   * Who is in the room now, for the preview: seats whose owner was seen lately and hasn't left,
   * so "Live now" doesn't count someone who closed the tab long ago.
   */
  public readonly online = computed(() =>
    this.view().people.filter((person) => person.isOnline(this.clock.now(), ONLINE_WINDOW_MS)),
  );

  /** The link as people see it, e.g. `planningpoker.example.com/r/sprint-42-x7k2ab`. */
  public readonly linkLabel = `${inject(APP_ORIGIN).replace(/^https?:\/\//, '')}/${ROOM_ROUTE_SEGMENT}/${this.roomId}`;

  /** The seat as it will look, from the form so far. */
  public readonly seat: Signal<ISeatProfile>;

  /** The join button's words: "Join as Jordan" once a name is typed. */
  public readonly joinLabel: Signal<string>;

  // Read lazily by `online`, so declaring it after is safe.
  private readonly clock = inject(CLOCK);
  private readonly auth = inject(IAuthService);
  private readonly session = inject(GuestSessionService);
  private readonly rooms = inject(RoomsService);
  private readonly participants = inject(ParticipantsService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly profiles = inject(LocalProfileService);
  private readonly logger = inject(LoggerService);
  private readonly terms = inject(TermsService);
  private readonly joins = new Subject<void>();
  private readonly acceptances = new Subject<void>();
  private defaultsApplied = false;
  /** Set when the terms were accepted on this page, by someone who may already have a seat. */
  private acceptedHere = false;

  public constructor() {
    super();
    this.setData(
      this.terms.accepted() ? LOADING_JOIN : { ...LOADING_JOIN, status: JoinStatus.Terms },
    );
    const values = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
      initialValue: this.form.getRawValue(),
    });
    this.seat = computed(() => {
      const { name, colour, role, avatar } = values();
      return { displayName: name.trim(), colour, role, avatar };
    });
    this.joinLabel = computed(() => {
      const first = firstNameOf(this.seat().displayName);
      return first ? JOIN_MESSAGES.joinAsPrefix + first : JOIN_MESSAGES.joinLabel;
    });
  }

  /** Accepts the terms and opens the room, or explains the missing tick. */
  public acceptTerms(): void {
    if (this.termsControl.invalid) {
      this.termsControl.markAsTouched();
      return;
    }
    this.terms.accept();
    this.acceptedHere = true;
    this.patch({ status: JoinStatus.Loading });
    this.acceptances.next();
  }

  /** Shows the guest form or the account tab. */
  public showTab(tab: JoinTab): void {
    this.patch({ tab });
  }

  /** Picks a seat colour. */
  public pickColour(index: number): void {
    this.form.controls.colour.setValue(index);
  }

  /** Picks the avatar's animal. */
  public pickAvatar(animal: Animal): void {
    this.form.controls.avatar.setValue(animal);
  }

  /** Picks player or spectator. */
  public pickRole(role: ParticipantRole): void {
    this.form.controls.role.setValue(role);
  }

  /** Takes the seat, or shows the form's errors when it isn't valid. */
  public join(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.joins.next();
  }

  protected override attachViewHandler(): Observable<unknown> {
    // A retired room's id (ADR-0017): gone, said without a read the rules would refuse.
    if (!isCurrentRoomId(this.roomId)) {
      this.patch({ status: JoinStatus.Missing });
      return of(null);
    }
    // defer: what was accepted is read when the page starts, not when the stream is built.
    return defer(() => (this.terms.accepted() ? of(undefined) : this.acceptances)).pipe(
      // One acceptance at most, so switchMap only ever opens the room once.
      switchMap(() => this.session.ensureSignedIn()),
      tap((user) => {
        this.prefillName(user.displayName);
      }),
      switchMap((user) =>
        combineLatest([
          this.rooms.watch(this.roomId),
          this.participants.watchAll(this.roomId),
        ]).pipe(
          tap(([room, people]) => {
            this.show(room, people);
            this.returnToSeat(room, people, user.uid);
          }),
        ),
      ),
      catchError((error: unknown) => {
        this.logger.error('Loading the room to join', error);
        this.patch({ status: isRefused(error) ? JoinStatus.Paused : JoinStatus.Failed });
        return of(null);
      }),
    );
  }

  protected override attachCommandHandler(): Observable<unknown> {
    // exhaustMap: a second click while the seat is being taken is ignored, not queued.
    return this.joins.pipe(exhaustMap(() => this.takeSeat()));
  }

  private show(room: Room | null, people: readonly Participant[]): void {
    this.patch({ status: room === null ? JoinStatus.Missing : JoinStatus.Ready, room, people });
    if (!this.defaultsApplied && room !== null) {
      this.defaultsApplied = true;
      this.applyDefaults(room, people);
    }
  }

  /**
   * The room's guard sends newcomers who haven't accepted the terms here, and someone whose seat
   * lives in another browser can arrive too: once they accept, a seated visitor goes straight
   * back to the room.
   */
  private returnToSeat(room: Room | null, people: readonly Participant[], uid: string): void {
    const seated = room !== null && people.some((person) => person.uid === uid);
    if (this.acceptedHere && seated) {
      void this.router.navigate(roomCommands(this.roomId));
    }
    this.acceptedHere = false;
  }

  /** Once, when the room first shows: the room's default role and a colour nobody has yet. */
  private applyDefaults(room: Room, people: readonly Participant[]): void {
    const taken = new Set(people.map((person) => person.colourIndex));
    const free = AVATAR_PALETTE.findIndex((_, index) => !taken.has(index));
    this.form.patchValue({
      colour: Math.max(free, 0),
      role: room.spectatorsByDefault ? ParticipantRole.Spectator : ParticipantRole.Player,
    });
  }

  private prefillName(displayName: string): void {
    if (displayName !== '' && this.form.controls.name.value === '') {
      this.form.controls.name.setValue(displayName);
    }
  }

  private takeSeat(): Observable<void> {
    const profile = this.seat();
    this.patch({ joining: true });
    return this.auth.signInAsGuest(profile.displayName).pipe(
      // One user arrives, so switchMap only ever follows one join.
      switchMap((user) => this.participants.join(this.roomId, user.uid, profile)),
      tap(() => {
        this.profiles.save({ name: profile.displayName, avatar: profile.avatar });
        void this.router.navigate(roomCommands(this.roomId));
      }),
      catchError((error: unknown) => {
        this.logger.error('Joining a room', error);
        this.toast.show(this.joinFailure(error), ToastTone.Error);
        return EMPTY;
      }),
      finalize(() => {
        this.patch({ joining: false });
      }),
    );
  }

  /** @returns Why joining failed: a full room, the daily pause, or the connection. */
  private joinFailure(error: unknown): string {
    if (!isRefused(error)) {
      return JOIN_MESSAGES.joinFailed;
    }
    return this.view().people.length >= USAGE_LIMITS.peoplePerRoom
      ? USAGE_MESSAGES.roomFull
      : USAGE_MESSAGES.pausedShort;
  }

  private patch(change: Partial<IJoinState>): void {
    this.updateData((current) => ({ ...(current ?? LOADING_JOIN), ...change }));
  }
}
