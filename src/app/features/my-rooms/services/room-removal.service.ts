import { Service, inject } from '@angular/core';
import {
  type Observable,
  catchError,
  forkJoin,
  map,
  of,
  switchMap,
  take,
  throwError,
  timeout,
} from 'rxjs';
import { IAuthService } from '@core/interfaces/i-auth-service';
import { RoomRole } from '@shared/enums/room-role.enum';
import { type ISavedRoom } from '@shared/interfaces/i-saved-room';
import { ParticipantsService } from '@shared/services/participants.service';
import { RoomsService } from '@shared/services/rooms.service';
import { isCurrentRoomId } from '@shared/utils/room-id.util';
import { REMOVAL_TIMEOUT_MS } from '../models/my-rooms-messages.constants';
import { RoomRemoval } from '../models/room-removal.enum';

/**
 * Forgets a room for good (ADR-0014): its moderator deletes it for everyone; anyone else gives up
 * their seat. The Firebase functions then erase what is underneath: people, stories, votes, code.
 */
@Service()
export class RoomRemovalService {
  private readonly auth = inject(IAuthService);
  private readonly rooms = inject(RoomsService);
  private readonly participants = inject(ParticipantsService);

  /**
   * @param room The room, as My rooms remembers it.
   * @returns What was done, once the server has confirmed it; errors when it couldn't be.
   */
  public remove(room: ISavedRoom): Observable<RoomRemoval> {
    return this.auth.user$.pipe(
      take(1),
      // take(1): one session, so switchMap only ever follows one removal.
      switchMap((user) => {
        if (user === null) {
          return of(RoomRemoval.NotSignedIn);
        }
        // A retired room (ADR-0017) is erased by the owner's clean-up; there is nothing to write.
        if (!isCurrentRoomId(room.id)) {
          return of(RoomRemoval.Gone);
        }
        return room.role === RoomRole.Moderator
          ? this.deleteRoom(room.id, user.uid)
          : this.leave(room.id, user.uid);
      }),
      // Offline, Firestore holds a write until the connection is back instead of failing it.
      timeout(REMOVAL_TIMEOUT_MS),
    );
  }

  private deleteRoom(roomId: string, uid: string): Observable<RoomRemoval> {
    return this.rooms.delete(roomId).pipe(
      map(() => RoomRemoval.Deleted),
      // Refused: the room is already gone, or this browser is a different guest now.
      catchError((error: unknown) => this.whyRefused(roomId, uid, error)),
    );
  }

  private whyRefused(roomId: string, uid: string, error: unknown): Observable<RoomRemoval> {
    return this.rooms.watch(roomId).pipe(
      take(1),
      switchMap((room) => {
        if (room === null) {
          return of(RoomRemoval.Gone);
        }
        return room.isModeratedBy(uid) ? throwError(() => error) : of(RoomRemoval.NotSignedIn);
      }),
    );
  }

  private leave(roomId: string, uid: string): Observable<RoomRemoval> {
    return forkJoin({
      seat: this.participants.watchOne(roomId, uid).pipe(take(1)),
      room: this.rooms.watch(roomId).pipe(take(1)),
    }).pipe(
      // Deleted even when it reads as missing: offline, every document does, and the confirmed
      // write is what proves the seat is gone. A seat in a deleted room isn't counted out: the
      // room's counters are gone with it (ADR-0016).
      switchMap(({ seat, room }) =>
        this.participants
          .leave(roomId, uid, seat !== null && room !== null)
          .pipe(map(() => (seat === null ? RoomRemoval.Gone : RoomRemoval.Left))),
      ),
    );
  }
}
