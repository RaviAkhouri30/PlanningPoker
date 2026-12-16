import { RoomDefaultsService } from '@shared/services/room-defaults.service';
import { Injectable, type Signal, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import {
  EMPTY,
  type Observable,
  Subject,
  catchError,
  exhaustMap,
  filter,
  finalize,
  merge,
  switchMap,
  take,
  tap,
} from 'rxjs';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { RANDOM } from '@core/tokens/random.token';
import { ViewModel } from '@shared/base/view-model';
import { animalAt, animalFace } from '@shared/constants/animals.constants';
import { LIMITS } from '@shared/constants/limits.constants';
import { ROOM_ROUTE_SEGMENT, roomCommands } from '@shared/constants/routes.constants';
import { type Animal } from '@shared/enums/animal.enum';
import { ParticipantRole } from '@shared/enums/participant-role.enum';
import { ToastTone } from '@shared/enums/toast-tone.enum';
import { GuestSessionService } from '@shared/services/guest-session.service';
import { LocalProfileService } from '@shared/services/local-profile.service';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { RoomsService } from '@shared/services/rooms.service';
import { TermsService } from '@shared/services/terms.service';
import { ToastService } from '@shared/services/toast.service';
import { firstNameOf } from '@shared/utils/display.util';
import { isIssuableRoomCode, normaliseRoomCode, slugify } from '@shared/utils/room-id.util';
import { isRefused } from '@shared/utils/store-error.util';
import { createFailure } from '../models/create-failure.util';
import { mustBeAccepted } from '@shared/validators/accepted.validator';
import { TextValidators } from '@shared/validators/text.validators';
import { type ILocalProfile } from '@shared/interfaces/i-local-profile';
import { CreateOrigin } from '../models/create-origin.enum';
import { CreateStep } from '../models/create-step.enum';
import { IDLE_LANDING, type ILandingState } from '../models/i-landing-state';
import { LANDING_MESSAGES } from '../models/landing-messages.constants';

/**
 * The landing page: create a room as a guest (you become its moderator), or find one by code.
 * Owns both forms and their commands; navigation happens once the room exists.
 */
@Injectable()
export class LandingViewModel extends ViewModel<ILandingState> {
  /**
   * The display name, the avatar, the optional room name, whether the organiser only facilitates,
   * and the accepted terms. The box starts unticked for every room, even when this browser
   * accepted the current version before: the owner's call, so each room is created with an
   * explicit acceptance.
   * The name and avatar start as this browser last used them; a first visit gets a random animal.
   */
  public readonly createForm = new FormGroup({
    name: new FormControl(inject(LocalProfileService).profile()?.name ?? '', {
      nonNullable: true,
      validators: [TextValidators.notBlank, TextValidators.maxTrimmed(LIMITS.displayName)],
    }),
    roomName: new FormControl('', {
      nonNullable: true,
      validators: [TextValidators.maxTrimmed(LIMITS.roomName)],
    }),
    avatar: new FormControl<Animal>(
      inject(LocalProfileService).profile()?.avatar ?? animalAt(inject(RANDOM)()),
      { nonNullable: true },
    ),
    /**
     * The organiser runs the session without voting (a scrum master, say). On for a first room:
     * the owner's call, as most rooms are created by whoever runs the session. After that, the
     * choice this browser made last ("I vote too" in Room settings, or this box).
     */
    facilitate: new FormControl(!inject(RoomDefaultsService).read().moderatorVotes, {
      nonNullable: true,
    }),
    terms: new FormControl(false, {
      nonNullable: true,
      validators: [mustBeAccepted],
    }),
  });

  /** "Got a code?" */
  public readonly codeForm = new FormGroup({
    code: new FormControl('', { nonNullable: true }),
  });

  /** The forms' progress and errors, never undefined. */
  public readonly view = computed(() => this.data() ?? IDLE_LANDING);

  /** The start of every room link, e.g. `planningpoker.example.com/r/`. */
  public readonly linkPrefix = `${inject(APP_ORIGIN).replace(/^https?:\/\//, '')}/${ROOM_ROUTE_SEGMENT}/`;

  /** The room link's slug as it will look, from the room name typed so far. */
  public readonly slugPreview: Signal<string>;

  /** The create button's words: "Create room as Alex" once a name is typed. */
  public readonly createLabel: Signal<string>;

  /** Why the hero's last try failed, or `null`: one form shows it, so it is announced once. */
  public readonly heroError = computed(() => this.errorFrom(CreateOrigin.Hero));

  /** Why the closing call to action's last try failed, or `null`. */
  public readonly closingError = computed(() => this.errorFrom(CreateOrigin.Closing));

  /** Whether this browser has rooms to go back to (the header links to My rooms). */
  public readonly hasRooms = computed(() => this.myRooms.rooms().length > 0);

  /** The picked animal, for the picker. */
  public readonly avatar: Signal<Animal>;

  /** The organiser's seat colour: the one their animal looks best on. */
  public readonly avatarColour: Signal<number>;

  private readonly auth = inject(IAuthService);
  private readonly session = inject(GuestSessionService);
  private readonly rooms = inject(RoomsService);
  private readonly defaults = inject(RoomDefaultsService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly logger = inject(LoggerService);
  private readonly profiles = inject(LocalProfileService);
  private readonly terms = inject(TermsService);
  // Read lazily by `hasRooms`, so declaring it after is safe.
  private readonly myRooms = inject(MyRoomsService);
  private readonly creates = new Subject<CreateOrigin>();
  private readonly codeLookups = new Subject<string>();

  public constructor() {
    super();
    this.setData(IDLE_LANDING);
    const form = this.createForm.controls;
    const roomName = toSignal(form.roomName.valueChanges, { initialValue: '' });
    const name = toSignal(form.name.valueChanges, { initialValue: form.name.value });
    this.avatar = toSignal(form.avatar.valueChanges, { initialValue: form.avatar.value });
    this.avatarColour = computed(() => animalFace(this.avatar())?.colour ?? 0);
    this.slugPreview = computed(() => slugify(roomName()) || LANDING_MESSAGES.slugPlaceholder);
    this.createLabel = computed(() => {
      if (this.errorFrom(CreateOrigin.Hero) !== null) {
        return LANDING_MESSAGES.retryLabel;
      }
      const first = firstNameOf(name());
      return first ? LANDING_MESSAGES.createAsPrefix + first : LANDING_MESSAGES.createLabel;
    });
  }

  /**
   * Creates the room, or shows the form's errors when it isn't valid. A missed terms box also gets
   * a toast: it sits under a long form, and on a phone its message can be off the screen.
   */
  public createRoom(origin = CreateOrigin.Hero): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      if (this.createForm.controls.terms.invalid) {
        this.toast.show(LANDING_MESSAGES.termsToast, ToastTone.Error);
      }
      return;
    }
    this.terms.accept();
    this.creates.next(origin);
  }

  /** Picks the organiser's animal. */
  public pickAvatar(animal: Animal): void {
    this.createForm.controls.avatar.setValue(animal);
  }

  /** Looks the typed code up, or explains what is missing: a well-formed code, or the terms. */
  public joinByCode(): void {
    const code = normaliseRoomCode(this.codeForm.controls.code.value);
    if (code === null) {
      this.patch({ codeError: LANDING_MESSAGES.codeInvalid });
      return;
    }
    // A code with a 0, 1, O or I can't exist: say so now, rather than asking the server (which
    // refuses such look-ups, and a refusal reads like an outage).
    if (!isIssuableRoomCode(code)) {
      this.patch({ codeError: LANDING_MESSAGES.codeUnknown });
      return;
    }
    // Looking a code up signs the visitor in as a guest, so the terms come first here too,
    // unless this browser already accepted the current version (joining asks once per version).
    const terms = this.createForm.controls.terms;
    if (!this.terms.accepted() && terms.invalid) {
      terms.markAsTouched();
      this.patch({ codeError: LANDING_MESSAGES.termsFirst });
      this.toast.show(LANDING_MESSAGES.termsToast, ToastTone.Error);
      return;
    }
    this.terms.accept();
    this.codeLookups.next(code);
  }

  protected override attachCommandHandler(): Observable<unknown> {
    return merge(
      // exhaustMap: a second click while a room is being created is ignored, not queued.
      this.creates.pipe(exhaustMap((origin) => this.create(origin))),
      this.codeLookups.pipe(exhaustMap((code) => this.lookUp(code))),
      this.prepareSignIn(),
    );
  }

  /**
   * Gets sign-in ready once the terms box is ticked, so "Create room" doesn't wait for the SDK and
   * the App Check token. Not before: the visitor hasn't agreed to anything until then.
   */
  private prepareSignIn(): Observable<void> {
    return this.createForm.controls.terms.valueChanges.pipe(
      filter((accepted) => accepted),
      // take(1) + switchMap: the first tick starts it once; prepare() completes and never errors.
      take(1),
      switchMap(() => this.auth.prepare()),
    );
  }

  private create(createOrigin: CreateOrigin): Observable<string> {
    const { name, roomName, facilitate, avatar } = this.createForm.getRawValue();
    // A facilitator sits as a spectator, so auto-reveal waits only for the players.
    const role = facilitate ? ParticipantRole.Spectator : ParticipantRole.Player;
    this.defaults.remember({ moderatorVotes: !facilitate });
    const displayName = name.trim();
    this.patch({ creating: true, createStep: CreateStep.SignIn, createError: null, createOrigin });
    return this.auth.signInAsGuest(displayName).pipe(
      tap(() => {
        this.patch({ createStep: CreateStep.Setup });
      }),
      // One user arrives, so switchMap only ever follows one creation.
      switchMap((user) =>
        this.rooms.create({
          name: roomName,
          moderatorUid: user.uid,
          moderator: { displayName, colour: this.avatarColour(), role, avatar },
        }),
      ),
      tap((roomId) => {
        this.open(roomId, { name: displayName, avatar });
      }),
      // The reason stays by the button, not in a toast that fades: the form is what the person is
      // looking at, and they need time to read why and what to try.
      catchError((error: unknown) => {
        this.logger.error('Creating a room', error);
        this.patch({ createError: createFailure(error) });
        return EMPTY;
      }),
      finalize(() => {
        this.patch({ creating: false });
      }),
    );
  }

  /** The room exists: remember the organiser's profile and go to it. */
  private open(roomId: string, profile: ILocalProfile): void {
    this.patch({ createStep: CreateStep.Open });
    this.profiles.save(profile);
    void this.router.navigate(roomCommands(roomId));
  }

  private lookUp(code: string): Observable<string | null> {
    this.patch({ joining: true, codeError: null });
    return this.session.ensureSignedIn().pipe(
      switchMap(() => this.rooms.findRoomId(code)),
      tap((roomId) => {
        if (roomId === null) {
          this.patch({ codeError: LANDING_MESSAGES.codeUnknown });
        } else {
          void this.router.navigate(roomCommands(roomId));
        }
      }),
      catchError((error: unknown) => {
        this.logger.error('Looking up a room code', error);
        this.patch({
          codeError: isRefused(error) ? LANDING_MESSAGES.codeRefused : LANDING_MESSAGES.codeFailed,
        });
        return EMPTY;
      }),
      finalize(() => {
        this.patch({ joining: false });
      }),
    );
  }

  private errorFrom(origin: CreateOrigin): string | null {
    const { createError, createOrigin } = this.view();
    return createOrigin === origin ? createError : null;
  }

  private patch(change: Partial<ILandingState>): void {
    this.updateData((current) => ({ ...(current ?? IDLE_LANDING), ...change }));
  }
}
