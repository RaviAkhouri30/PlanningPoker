import { inject } from '@angular/core';
import { type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { type Observable, catchError, map, of, switchMap, take } from 'rxjs';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { LoggerService } from '@core/services/logger.service';
import { ROOM_ID_PARAM, joinCommands } from '@shared/constants/routes.constants';
import { MyRoomsService } from '@shared/services/my-rooms.service';
import { TermsService } from '@shared/services/terms.service';
import { ParticipantsService } from '@shared/services/participants.service';
import { isCurrentRoomId } from '@shared/utils/room-id.util';

/**
 * A room's link shows the room to its participants and the join form to everyone else, so one
 * link works for the moderator, teammates and anyone it's forwarded to. A newcomer who hasn't
 * accepted the terms goes to the join page first, before Firebase or reCAPTCHA is even loaded.
 * A returning guest (who accepted an older version, or kept this room from before the terms
 * existed) goes on to the room, where the terms dialog asks them to accept the current version
 * before they can use it (ADR-0018).
 */
export const roomMemberGuard: CanActivateFn = (route): Observable<boolean | UrlTree> => {
  const router = inject(Router);
  const participants = inject(ParticipantsService);
  const logger = inject(LoggerService);
  const roomId = route.paramMap.get(ROOM_ID_PARAM) ?? '';
  const toJoin = router.createUrlTree(joinCommands(roomId));
  // A retired room's id (ADR-0017): the rules refuse it, and the join page says it is gone.
  if (!isCurrentRoomId(roomId) || !mayEnter(roomId)) {
    return of(toJoin);
  }
  return inject(IAuthService).user$.pipe(
    take(1),
    // take(1) on both: one decision per navigation, so no listener stays open.
    switchMap((user) =>
      user === null ? of(null) : participants.watchOne(roomId, user.uid).pipe(take(1)),
    ),
    map((seat) => (seat === null ? toJoin : true)),
    catchError((error: unknown) => {
      logger.error('Checking room membership', error);
      return of(toJoin);
    }),
  );
};

/** Whether the terms let this browser past the join page: accepted, or a returning guest. */
function mayEnter(roomId: string): boolean {
  const terms = inject(TermsService);
  if (terms.accepted() || terms.outdated()) {
    return true;
  }
  return inject(MyRoomsService)
    .rooms()
    .some((room) => room.id === roomId);
}
