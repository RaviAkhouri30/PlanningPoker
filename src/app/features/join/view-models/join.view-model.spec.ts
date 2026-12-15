import { LocalProfileService } from '@shared/services/local-profile.service';
import { Animal } from '@shared/enums/animal.enum';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { type Subscription, throwError } from 'rxjs';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { IRealtimeStore } from '@core/interfaces/i-realtime-store';
import { LoggerService } from '@core/services/logger.service';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { ParticipantRole } from '@shared/enums/participant-role.enum';
import { ToastService } from '@shared/services/toast.service';
import {
  acceptTerms,
  participantFields,
  refused,
  roomFields,
  seed,
  stored,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { JoinStatus, JoinTab } from '../models/i-join-state';
import { JOIN_MESSAGES } from '../models/join-messages.constants';
import { USAGE_LIMITS } from '@shared/constants/usage-limits.constants';
import { USAGE_MESSAGES } from '@shared/constants/usage-messages.constants';
import { JoinViewModel } from './join.view-model';

describe('JoinViewModel', () => {
  let navigate: ReturnType<typeof vi.spyOn>;
  let subscription: Subscription | undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...testBackendProviders(),
        provideRouter([]),
        { provide: APP_ORIGIN, useValue: 'https://planningpoker.test' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ roomId: 'room-aaaaaaaaaaaa' }) } },
        },
        JoinViewModel,
      ],
    });
    vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => undefined);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    subscription?.unsubscribe();
    vi.restoreAllMocks();
  });

  /** Most people arrive having accepted the terms; `accepted: false` is a first visit. */
  function start(accepted = true): JoinViewModel {
    if (accepted) {
      acceptTerms();
    }
    const model = TestBed.inject(JoinViewModel);
    subscription = model.init().subscribe();
    return model;
  }

  it('should show the room, its people and the link', async () => {
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields(),
      'rooms/room-aaaaaaaaaaaa/participants/mod': participantFields({ colour: 0 }),
    });

    const model = start();

    await vi.waitFor(() => {
      expect(model.view().status).toBe(JoinStatus.Ready);
    });
    expect(model.view().room?.name).toBe('Sprint 42');
    expect(model.view().people.map((person) => person.uid)).toEqual(['mod']);
    expect(model.linkLabel).toBe('planningpoker.test/r/room-aaaaaaaaaaaa');
  });

  it('should default to a free colour and the room’s default role', async () => {
    await seed({
      'rooms/room-aaaaaaaaaaaa': roomFields({ spectatorsByDefault: true }),
      'rooms/room-aaaaaaaaaaaa/participants/mod': participantFields({ colour: 0 }),
    });

    const model = start();

    await vi.waitFor(() => {
      expect(model.form.getRawValue()).toMatchObject({
        colour: 1,
        role: ParticipantRole.Spectator,
      });
    });
  });

  it('should say when no room has the link', async () => {
    const model = start();

    await vi.waitFor(() => {
      expect(model.view().status).toBe(JoinStatus.Missing);
    });
  });

  it('should say a retired room is gone, without signing in or reading it', () => {
    // The route the view model is built from: a link to a room from before 1.14.2.
    Object.assign(TestBed.inject(ActivatedRoute), {
      snapshot: { paramMap: convertToParamMap({ roomId: 'sprint-42-x7k2qp' }) },
    });
    const signIn = vi.spyOn(TestBed.inject(IAuthService), 'signInAsGuest');

    const model = start();

    expect(model.view().status).toBe(JoinStatus.Missing);
    expect(signIn).not.toHaveBeenCalled();
  });

  it('should say when the room cannot be read', async () => {
    vi.spyOn(TestBed.inject(IRealtimeStore), 'watchDocument').mockReturnValue(
      throwError(() => new Error('denied')),
    );

    const model = start();

    await vi.waitFor(() => {
      expect(model.view().status).toBe(JoinStatus.Failed);
    });
  });

  it('should say the app is paused when the room is refused', async () => {
    vi.spyOn(TestBed.inject(IRealtimeStore), 'watchDocument').mockReturnValue(
      throwError(() => refused()),
    );

    const model = start();

    await vi.waitFor(() => {
      expect(model.view().status).toBe(JoinStatus.Paused);
    });
  });

  it('should prefill the name of someone signed in before', async () => {
    await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields() });
    TestBed.inject(IAuthService).signInAsGuest('Jordan Lee').subscribe();

    const model = start();

    await vi.waitFor(() => {
      expect(model.form.controls.name.value).toBe('Jordan Lee');
    });
  });

  it('should fill in the name and avatar this browser last used when there are some', () => {
    TestBed.inject(LocalProfileService).save({ name: 'Maya Chen', avatar: Animal.Owl });

    const model = start();

    expect(model.form.getRawValue()).toMatchObject({ name: 'Maya Chen', avatar: Animal.Owl });
  });

  it('should preview the seat and label the button from the form', () => {
    const model = start();

    model.form.controls.name.setValue(' Jordan Lee ');
    model.pickColour(3);
    model.pickRole(ParticipantRole.Spectator);
    model.pickAvatar(Animal.Whale);
    model.showTab(JoinTab.Account);

    expect(model.seat()).toEqual({
      displayName: 'Jordan Lee',
      colour: 3,
      role: ParticipantRole.Spectator,
      avatar: Animal.Whale,
    });
    expect(model.joinLabel()).toBe('Join as Jordan');
    expect(model.view().tab).toBe(JoinTab.Account);
  });

  it('should show the errors instead of joining without a name', () => {
    const model = start();

    model.join();

    expect(model.form.controls.name.touched).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should take the seat and open the room', async () => {
    await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields() });
    const model = start();
    model.form.setValue({
      name: 'Jordan',
      colour: 2,
      role: ParticipantRole.Player,
      avatar: Animal.Tiger,
    });

    model.join();

    await vi.waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(['/', 'r', 'room-aaaaaaaaaaaa']);
    });
    await expect(
      stored('rooms/room-aaaaaaaaaaaa/participants/fake-guest-uid'),
    ).resolves.toMatchObject({
      displayName: 'Jordan',
      colour: 2,
      role: 'player',
      avatar: 'tiger',
    });
    expect(model.view().joining).toBe(false);
    expect(TestBed.inject(LocalProfileService).profile()).toEqual({
      name: 'Jordan',
      avatar: Animal.Tiger,
    });
  });

  it('should say the app is paused when a seat is refused in a room with space', async () => {
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    const model = start();
    vi.spyOn(TestBed.inject(IRealtimeStore), 'commit').mockReturnValue(throwError(() => refused()));
    model.form.controls.name.setValue('Jordan');

    model.join();

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith(USAGE_MESSAGES.pausedShort, expect.anything());
    });
  });

  it('should say the room is full when a seat is refused there', async () => {
    const people = Object.fromEntries(
      Array.from({ length: USAGE_LIMITS.peoplePerRoom }, (_, index) => [
        `rooms/room-aaaaaaaaaaaa/participants/p${String(index)}`,
        participantFields({ displayName: `P${String(index)}`, joinedAt: index }),
      ]),
    );
    await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields(), ...people });
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    const model = start();
    await vi.waitFor(() => {
      expect(model.view().people).toHaveLength(USAGE_LIMITS.peoplePerRoom);
    });
    vi.spyOn(TestBed.inject(IRealtimeStore), 'commit').mockReturnValue(throwError(() => refused()));
    model.form.controls.name.setValue('Jordan');

    model.join();

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith(USAGE_MESSAGES.roomFull, expect.anything());
    });
  });

  it('should say so when the seat cannot be taken', async () => {
    const show = vi.spyOn(TestBed.inject(ToastService), 'show');
    const model = start();
    vi.spyOn(TestBed.inject(IRealtimeStore), 'commit').mockReturnValue(
      throwError(() => new Error('denied')),
    );
    model.form.controls.name.setValue('Jordan');

    model.join();

    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledWith(JOIN_MESSAGES.joinFailed, expect.anything());
    });
  });

  describe('before the terms are accepted', () => {
    it('should ask for them without signing anyone in', () => {
      const signIn = vi.spyOn(TestBed.inject(IAuthService), 'signInAsGuest');

      const model = start(false);
      model.acceptTerms();

      expect(model.view().status).toBe(JoinStatus.Terms);
      expect(model.termsControl.touched).toBe(true);
      expect(signIn).not.toHaveBeenCalled();
    });

    it('should show the room once they are accepted', async () => {
      await seed({ 'rooms/room-aaaaaaaaaaaa': roomFields() });
      const model = start(false);
      model.termsControl.setValue(true);

      model.acceptTerms();

      await vi.waitFor(() => {
        expect(model.view().status).toBe(JoinStatus.Ready);
      });
      expect(navigate).not.toHaveBeenCalled();
    });

    it('should go straight back to the room when the guest already has a seat', async () => {
      await seed({
        'rooms/room-aaaaaaaaaaaa': roomFields(),
        'rooms/room-aaaaaaaaaaaa/participants/fake-guest-uid': participantFields(),
      });
      const model = start(false);
      model.termsControl.setValue(true);

      model.acceptTerms();

      await vi.waitFor(() => {
        expect(navigate).toHaveBeenCalledWith(['/', 'r', 'room-aaaaaaaaaaaa']);
      });
    });
  });
});
