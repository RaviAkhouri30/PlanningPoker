import { Service, inject } from '@angular/core';
import { type Observable, map, switchMap, take } from 'rxjs';
import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import { IRealtimeStore, SERVER_TIME } from '@core/interfaces/i-realtime-store';
import { RoomCounter } from '@shared/constants/usage-limits.constants';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { type ParticipantRole } from '@shared/enums/participant-role.enum';
import { type ISeatProfile } from '@shared/interfaces/i-seat-profile';
import { Participant } from '@shared/models/participant.model';
import { countIn, countOut } from './counter-writes';
import { participantFields, seatChanged } from './participant-fields';

/** The people in a room (`rooms/{roomId}/participants/{uid}`), shared by the join form and the room. */
@Service()
export class ParticipantsService {
  private readonly store = inject(IRealtimeStore);

  /**
   * @param roomId The room.
   * @returns Everyone in the room, in the order they joined, after every change.
   */
  public watchAll(roomId: string): Observable<readonly Participant[]> {
    return this.store
      .watchCollection(STORE_PATHS.participants(roomId), 'joinedAt')
      .pipe(map((documents) => documents.map((item) => new Participant(item.id, item.fields))));
  }

  /**
   * @param roomId The room.
   * @param uid The person.
   * @returns Their seat after every change, or `null` while they aren't in the room.
   */
  public watchOne(roomId: string, uid: string): Observable<Participant | null> {
    return this.store
      .watchDocument(STORE_PATHS.participant(roomId, uid))
      .pipe(map((fields) => (fields === null ? null : new Participant(uid, fields))));
  }

  /**
   * Takes a seat, counted against the room's size (ADR-0015), or updates the seat someone already
   * has. Rejoining keeps when they joined, and leaves presence to the room's heartbeat: the rules
   * refuse a presence stamp sooner than 20 seconds after the last one.
   * @param roomId The room.
   * @param uid The person.
   * @param profile Name, colour and role.
   * @returns Completes once stored.
   */
  public join(roomId: string, uid: string, profile: ISeatProfile): Observable<void> {
    const path = STORE_PATHS.participant(roomId, uid);
    return this.store.watchDocument(path).pipe(
      take(1),
      // take(1) means one inner commit; switchMap never has two to choose between.
      switchMap((existing) =>
        this.store.commit(
          existing === null
            ? [
                { kind: StoreWriteKind.Set, path, fields: participantFields(profile) },
                countIn(roomId, RoomCounter.People, uid),
              ]
            : [{ kind: StoreWriteKind.Update, path, fields: { ...profile, ...seatChanged() } }],
        ),
      ),
    );
  }

  /**
   * Makes someone a player or a spectator; the moderator uses it on their own seat to vote or
   * only facilitate.
   * @returns Completes once stored.
   */
  public setRole(roomId: string, uid: string, role: ParticipantRole): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.participant(roomId, uid),
        fields: { role, ...seatChanged() },
      },
    ]);
  }

  /**
   * Gives up a seat. The `eraseLeaversVotes` function then erases that person's votes (ADR-0014).
   * @param seated Whether the seat was there: only a seat that exists is counted out (ADR-0015).
   * @returns Completes once stored.
   */
  public leave(roomId: string, uid: string, seated = true): Observable<void> {
    const seat = {
      kind: StoreWriteKind.Delete,
      path: STORE_PATHS.participant(roomId, uid),
    } as const;
    return this.store.commit(seated ? [seat, countOut(roomId, RoomCounter.People, uid)] : [seat]);
  }

  /**
   * Tells the room this person has gone (their tab closed or left the room), so the seat shows as
   * away at once instead of after the missed heartbeats. Best effort: a closing tab may not get
   * the write out, and the heartbeat window still covers that.
   * @returns Completes once stored.
   */
  public markLeft(roomId: string, uid: string): Observable<void> {
    return this.setLeftAt(roomId, uid, SERVER_TIME);
  }

  /**
   * Clears the "gone" mark: this person has the room open again (a reload, or another tab).
   * @returns Completes once stored.
   */
  public markBack(roomId: string, uid: string): Observable<void> {
    return this.setLeftAt(roomId, uid, null);
  }

  /**
   * Tells the room this person is still there.
   * @returns Completes once stored.
   */
  public heartbeat(roomId: string, uid: string): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.participant(roomId, uid),
        fields: { lastSeenAt: SERVER_TIME },
      },
    ]);
  }

  private setLeftAt(
    roomId: string,
    uid: string,
    leftAt: typeof SERVER_TIME | null,
  ): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.participant(roomId, uid),
        fields: { leftAt },
      },
    ]);
  }
}
