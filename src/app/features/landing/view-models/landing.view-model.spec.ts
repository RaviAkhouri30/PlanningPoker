import { RoomRole } from '@shared/enums/room-role.enum';
import { LocalProfileService } from '@shared/services/local-profile.service';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { RoomDefaultsService } from '@shared/services/room-defaults.service';
import { Animal } from '@shared/enums/animal.enum';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { type Subscription, throwError } from 'rxjs';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { IRealtimeStore } from '@core/interfaces/i-realtime-store';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { ToastTone } from '@shared/enums/toast-tone.enum';
import { ToastService } from '@shared/services/toast.service';
import {
  acceptTerms,
  refused,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { LANDING_MESSAGES } from '../models/landing-messages.constants';
import { CreateStep } from '../models/create-step.enum';
import { LandingViewModel } from './landing.view-model';
import { CreateOrigin } from '../models/create-origin.enum';

describe('LandingViewModel', () => {
  let model: LandingViewModel;
  let navigate: ReturnType<typeof vi.spyOn>;
  let subscription: Subscription;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        provideRouter([]),
        { provide: APP_ORIGIN, useValue: 'https://planningpoker.test' },
        LandingViewModel,
      ],
    });
    vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => undefined);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    model = TestBed.inject(LandingViewModel);
    subscription = model.init().subscribe();
  });

  afterEach(() => {
    subscription.unsubscribe();
    vi.restoreAllMocks();
  });

  it('should preview the link and the button from what is typed', () => {
    expect(model.linkPrefix).toBe('planningpoker.test/r/');
    expect(model.slugPreview()).toBe(LANDING_MESSAGES.slugPlaceholder);
    expect(model.createLabel()).toBe(LANDING_MESSAGES.createLabel);

    model.createForm.setValue({
      name: 'Alex Kim',
      roomName: 'Sprint 42!',
      avatar: Animal.Fox,
      facilitate: false,
      terms: true,
    });

    expect(model.slugPreview()).toBe('sprint-42');
    expect(model.createLabel()).toBe('Create room as Alex');
  });

  it('should fill in the name and avatar this browser last used when there are some', () => {
    TestBed.inject(LocalProfileService).save({ name: 'Maya Chen', avatar: Animal.Owl });

    const again = TestBed.runInInjectionContext(() => new LandingViewModel());

    expect(again.createForm.getRawValue()).toMatchObject({ name: 'Maya Chen', avatar: Animal.Owl });
    expect(again.createLabel()).toBe('Create room as Maya');
  });

  it('should link to My rooms once this browser has a room', () => {
    expect(model.hasRooms()).toBe(false);

    TestBed.inject(MyRoomsService).remember({
      id: 'room-aaaaaaaaaaaa',
      name: 'Sprint',
      code: '',
      role: RoomRole.Moderator,
      lastVisit: 1,
    });

    expect(model.hasRooms()).toBe(true);
  });

  it('should start with the organiser facilitating when the form first shows', () => {
    expect(model.createForm.controls.facilitate.value).toBe(true);
  });

  it('should start with the organiser voting when this browser chose that last', () => {
    TestBed.inject(RoomDefaultsService).remember({ moderatorVotes: true });

    const next = TestBed.runInInjectionContext(() => new LandingViewModel());

    expect(next.createForm.controls.facilitate.value).toBe(false);
  });

  it('should seat the organiser on the colour their animal suits when they pick one', () => {
    model.pickAvatar(Animal.Penguin);

    expect(model.avatar()).toBe(Animal.Penguin);
    expect(model.avatarColour()).toBe(4);
  });

  it('should show the errors instead of creating when the name is blank', () => {
    model.createRoom();

    expect(model.createForm.controls.name.touched).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should create the room with the guest as moderator and open it', async () => {
    model.createForm.setValue({
      name: ' Alex Kim ',
      roomName: 'Sprint 42',
      avatar: Animal.Fox,
      facilitate: false,
      terms: true,
    });

    model.createRoom();

    await vi.waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(['/', 'r', 'sprint-42-aaaaaaaaaaaa']);
    });
    await expect(
      stored('rooms/sprint-42-aaaaaaaaaaaa/participants/fake-guest-uid'),
    ).resolves.toMatchObject({
      displayName: 'Alex Kim',
      avatar: 'fox',
      colour: 1,
    });
    expect(model.view().creating).toBe(false);
    // The last step reached before the room opened.
    expect(model.view().createStep).toBe(CreateStep.Open);
    expect(TestBed.inject(LocalProfileService).profile()).toEqual({
      name: 'Alex Kim',
      avatar: Animal.Fox,
    });
    expect(TestBed.inject(RoomDefaultsService).read().moderatorVotes).toBe(true);
  });

  it('should seat the organiser as a non-voting facilitator when they choose to', async () => {
    model.createForm.setValue({
      name: 'Sam Lee',
      roomName: 'Sprint 43',
      avatar: Animal.Fox,
      facilitate: true,
      terms: true,
    });

    model.createRoom();

    await vi.waitFor(() => {
      expect(navigate).toHaveBeenCalled();
    });
    await expect(
      stored('rooms/sprint-43-aaaaaaaaaaaa/participants/fake-guest-uid'),
    ).resolves.toMatchObject({ role: 'spectator' });
  });

  it('should keep the reason by the button and offer a retry when the room cannot be created', async () => {
    const commit = vi
      .spyOn(TestBed.inject(IRealtimeStore), 'commit')
      .mockReturnValue(throwError(() => new Error('down')));
    model.createForm.setValue({
      name: 'Alex',
      roomName: '',
      avatar: Animal.Fox,
      facilitate: false,
      terms: true,
    });

    model.createRoom();

    await vi.waitFor(() => {
      expect(model.view().createError).toBe(LANDING_MESSAGES.createFailed);
    });
    expect(model.view().creating).toBe(false);
    expect(model.createLabel()).toBe(LANDING_MESSAGES.retryLabel);
    commit.mockRestore();
  });

  it('should show the failure only by the closing form when that form asked', async () => {
    const commit = vi
      .spyOn(TestBed.inject(IRealtimeStore), 'commit')
      .mockReturnValue(throwError(() => new Error('down')));
    model.createForm.setValue({
      name: 'Alex',
      roomName: '',
      avatar: Animal.Fox,
      facilitate: false,
      terms: true,
    });

    model.createRoom(CreateOrigin.Closing);

    await vi.waitFor(() => {
      expect(model.closingError()).toBe(LANDING_MESSAGES.createFailed);
    });
    expect(model.heroError()).toBeNull();
    commit.mockRestore();
  });

  it('should clear the last failure when the person tries again', async () => {
    const commit = vi
      .spyOn(TestBed.inject(IRealtimeStore), 'commit')
      .mockReturnValue(throwError(() => new Error('down')));
    model.createForm.setValue({
      name: 'Alex',
      roomName: '',
      avatar: Animal.Fox,
      facilitate: false,
      terms: true,
    });
    model.createRoom();
    await vi.waitFor(() => {
      expect(model.view().createError).not.toBeNull();
    });
    commit.mockRestore();

    model.createRoom();

    expect(model.view().createError).toBeNull();
  });

  it('should get sign-in ready once when the terms box is first ticked', () => {
    const prepare = vi.spyOn(TestBed.inject(IAuthService), 'prepare');
    const terms = model.createForm.controls.terms;

    terms.setValue(false);
    terms.setValue(true);
    terms.setValue(false);
    terms.setValue(true);

    expect(prepare).toHaveBeenCalledTimes(1);
  });

  it('should explain the format of a malformed code', () => {
    model.codeForm.setValue({ code: 'nope' });

    model.joinByCode();

    expect(model.view().codeError).toBe(LANDING_MESSAGES.codeInvalid);
  });

  it('should open the room a code belongs to', async () => {
    model.createForm.controls.terms.setValue(true);
    await seed({ 'roomCodes/X7K2-92QP': { roomId: 'room-aaaaaaaaaaaa' } });
    model.codeForm.setValue({ code: 'x7k292qp' });

    model.joinByCode();

    await vi.waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(['/', 'r', 'room-aaaaaaaaaaaa']);
    });
    expect(model.view()).toMatchObject({ joining: false, codeError: null });
  });

  it('should say when no room has the code', async () => {
    model.createForm.controls.terms.setValue(true);
    model.codeForm.setValue({ code: 'X7K2-92QP' });

    model.joinByCode();

    await vi.waitFor(() => {
      expect(model.view().codeError).toBe(LANDING_MESSAGES.codeUnknown);
    });
  });

  it('should say when the code cannot be looked up', async () => {
    model.createForm.controls.terms.setValue(true);
    vi.spyOn(TestBed.inject(IAuthService), 'signInAsGuest').mockReturnValue(
      throwError(() => new Error('offline')),
    );
    model.codeForm.setValue({ code: 'X7K2-92QP' });

    model.joinByCode();

    await vi.waitFor(() => {
      expect(model.view().codeError).toBe(LANDING_MESSAGES.codeFailed);
    });
  });

  it('should name the likely causes when looking up the code is refused', async () => {
    model.createForm.controls.terms.setValue(true);
    vi.spyOn(TestBed.inject(IRealtimeStore), 'watchDocument').mockReturnValue(
      throwError(() => refused()),
    );
    model.codeForm.setValue({ code: 'X7K2-92QP' });

    model.joinByCode();

    await vi.waitFor(() => {
      expect(model.view().codeError).toBe(LANDING_MESSAGES.codeRefused);
    });
  });

  it('should say no room has a code with characters no code uses, without asking the server', () => {
    model.createForm.controls.terms.setValue(true);
    const watch = vi.spyOn(TestBed.inject(IRealtimeStore), 'watchDocument');
    model.codeForm.setValue({ code: 'ZZZZ-0000' });

    model.joinByCode();

    expect(model.view().codeError).toBe(LANDING_MESSAGES.codeUnknown);
    expect(watch).not.toHaveBeenCalled();
  });

  it('should not sign anyone in or create a room before the terms are accepted', () => {
    const signIn = vi.spyOn(TestBed.inject(IAuthService), 'signInAsGuest');
    model.createForm.controls.name.setValue('Alex');

    model.createRoom();

    expect(model.createForm.controls.terms.touched).toBe(true);
    expect(signIn).not.toHaveBeenCalled();
  });

  it('should show an error toast when the terms box is missed on create', () => {
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    model.createForm.controls.name.setValue('Alex');

    model.createRoom();

    expect(show).toHaveBeenCalledWith(LANDING_MESSAGES.termsToast, ToastTone.Error);
  });

  it('should show no toast when only the name is missing on create', () => {
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    model.createForm.controls.terms.setValue(true);

    model.createRoom();

    expect(model.createForm.controls.name.touched).toBe(true);
    expect(show).not.toHaveBeenCalled();
  });

  it('should not sign anyone in to look a code up before the terms are accepted', () => {
    const signIn = vi.spyOn(TestBed.inject(IAuthService), 'signInAsGuest');
    model.codeForm.setValue({ code: 'X7K2-92QP' });

    model.joinByCode();

    expect(model.view().codeError).toBe(LANDING_MESSAGES.termsFirst);
    expect(signIn).not.toHaveBeenCalled();
  });

  it('should leave the terms box unticked for every new room even when accepted before', () => {
    acceptTerms();

    const again = TestBed.runInInjectionContext(() => new LandingViewModel());

    expect(again.createForm.controls.terms.value).toBe(false);
    expect(again.createForm.controls.terms.invalid).toBe(true);
  });

  it('should look a code up without the box when this browser accepted the current terms', async () => {
    acceptTerms();
    await seed({ 'roomCodes/X7K2-92QP': { roomId: 'room-aaaaaaaaaaaa' } });
    model.codeForm.setValue({ code: 'X7K2-92QP' });

    model.joinByCode();

    await vi.waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(['/', 'r', 'room-aaaaaaaaaaaa']);
    });
  });
});
