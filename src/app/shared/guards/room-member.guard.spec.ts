import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  Router,
  type RouterStateSnapshot,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { type Observable, firstValueFrom, throwError } from 'rxjs';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { LoggerService } from '@core/services/logger.service';
import { RoomRole } from '@shared/enums/room-role.enum';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { TermsService } from '@shared/services/terms.service';
import { ParticipantsService } from '@shared/services/participants.service';
import {
  acceptTerms,
  participantFields,
  seed,
  testBackendProviders,
} from '@shared/testing/test-backend';
import { roomMemberGuard } from './room-member.guard';

describe('roomMemberGuard', () => {
  const route = {
    paramMap: convertToParamMap({ roomId: 'room-aaaaaaaaaaaa' }),
  } as ActivatedRouteSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...testBackendProviders(), provideRouter([])] });
    acceptTerms();
  });

  function decide(): Promise<unknown> {
    return firstValueFrom(
      TestBed.runInInjectionContext(
        () => roomMemberGuard(route, {} as RouterStateSnapshot) as Observable<unknown>,
      ),
    );
  }

  function joinUrl(): string {
    return TestBed.inject(Router).serializeUrl(
      TestBed.inject(Router).createUrlTree(['/r', 'room-aaaaaaaaaaaa', 'join']),
    );
  }

  it('should send someone signed out to the join form', async () => {
    const decision = await decide();

    expect(TestBed.inject(Router).serializeUrl(decision as never)).toBe(joinUrl());
  });

  it('should send a signed-in non-participant to the join form', async () => {
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Sam'));

    expect(TestBed.inject(Router).serializeUrl((await decide()) as never)).toBe(joinUrl());
  });

  it('should send a retired room’s link to the join form without reading it', async () => {
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Sam'));
    const watchOne = vi.spyOn(TestBed.inject(ParticipantsService), 'watchOne');
    const retired = { paramMap: convertToParamMap({ roomId: 'sprint-42-x7k2qp' }) };

    const decision = await firstValueFrom(
      TestBed.runInInjectionContext(
        () =>
          roomMemberGuard(
            retired as ActivatedRouteSnapshot,
            {} as RouterStateSnapshot,
          ) as Observable<unknown>,
      ),
    );

    expect(TestBed.inject(Router).serializeUrl(decision as never)).toBe('/r/sprint-42-x7k2qp/join');
    expect(watchOne).not.toHaveBeenCalled();
  });

  it('should let a participant into the room', async () => {
    const user = await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Sam'));
    await seed({ [`rooms/room-aaaaaaaaaaaa/participants/${user.uid}`]: participantFields() });

    await expect(decide()).resolves.toBe(true);
  });

  it('should log and send to the join form when the check fails', async () => {
    await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Sam'));
    vi.spyOn(TestBed.inject(ParticipantsService), 'watchOne').mockReturnValue(
      throwError(() => new Error('x')),
    );
    const error = vi
      .spyOn(TestBed.inject(LoggerService), 'error')
      .mockImplementation(() => undefined);

    expect(TestBed.inject(Router).serializeUrl((await decide()) as never)).toBe(joinUrl());
    expect(error).toHaveBeenCalled();
  });

  it('should send a newcomer who has not accepted the terms to the join page', async () => {
    const user = await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Sam'));
    await seed({ [`rooms/room-aaaaaaaaaaaa/participants/${user.uid}`]: participantFields() });
    notAccepted({ outdated: false });
    const watchOne = vi.spyOn(TestBed.inject(ParticipantsService), 'watchOne');

    expect(TestBed.inject(Router).serializeUrl((await decide()) as never)).toBe(joinUrl());
    expect(watchOne).not.toHaveBeenCalled();
  });

  it('should let a participant who accepted older terms into the room for the dialog', async () => {
    const user = await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Sam'));
    await seed({ [`rooms/room-aaaaaaaaaaaa/participants/${user.uid}`]: participantFields() });
    notAccepted({ outdated: true });

    await expect(decide()).resolves.toBe(true);
  });

  it('should let a participant whose room predates the terms into the room for the dialog', async () => {
    const user = await firstValueFrom(TestBed.inject(IAuthService).signInAsGuest('Sam'));
    await seed({ [`rooms/room-aaaaaaaaaaaa/participants/${user.uid}`]: participantFields() });
    notAccepted({ outdated: false });
    TestBed.inject(MyRoomsService).remember({
      id: 'room-aaaaaaaaaaaa',
      name: 'Sprint',
      code: 'X7K2-92QP',
      role: RoomRole.Moderator,
      lastVisit: 1,
    });

    await expect(decide()).resolves.toBe(true);
  });

  function notAccepted({ outdated }: { outdated: boolean }): void {
    const terms = TestBed.inject(TermsService);
    vi.spyOn(terms, 'accepted').mockReturnValue(false);
    vi.spyOn(terms, 'outdated').mockReturnValue(outdated);
  }
});
