import { Service, inject } from '@angular/core';
import { type Observable, map, retry } from 'rxjs';
import { StoreWriteKind } from '@core/enums/store-write-kind.enum';
import { IRealtimeStore, SERVER_TIME } from '@core/interfaces/i-realtime-store';
import { ROUND_VOTES_RETRIES, ROUND_VOTES_RETRY_MS } from '@shared/constants/room.constants';
import { STORE_PATHS } from '@shared/constants/store-paths.constants';
import { seatChanged } from '@shared/services/participant-fields';
import { FieldReader } from '@shared/utils/fields.util';

/** Every revealed card of a round, by voter uid. */
export type RoundVotes = ReadonlyMap<string, string>;

/**
 * Votes (`rooms/{roomId}/rounds/{round}/votes/{uid}`). A vote is secret until its round is
 * revealed: the rules let people read only their own until `rounds/{round}` exists (ADR-0008),
 * and the room sees who has voted through `participants/{uid}.votedRound`.
 */
@Service()
export class VotesService {
  private readonly store = inject(IRealtimeStore);

  /**
   * Casts or changes this person's vote, and marks them as voted, in one batch. The vote names its
   * room and voter so the leaver clean-up finds it with a query (ADR-0017).
   * @returns Completes once stored.
   */
  public cast(roomId: string, round: number, uid: string, card: string): Observable<void> {
    return this.store.commit([
      {
        kind: StoreWriteKind.Set,
        path: STORE_PATHS.vote(roomId, round, uid),
        fields: { value: card, castAt: SERVER_TIME, uid, roomId },
      },
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.participant(roomId, uid),
        fields: { votedRound: round, ...seatChanged() },
      },
    ]);
  }

  /**
   * Takes this person's vote back.
   * @returns Completes once stored.
   */
  public retract(roomId: string, round: number, uid: string): Observable<void> {
    return this.store.commit([
      { kind: StoreWriteKind.Delete, path: STORE_PATHS.vote(roomId, round, uid) },
      {
        kind: StoreWriteKind.Update,
        path: STORE_PATHS.participant(roomId, uid),
        fields: { votedRound: null, ...seatChanged() },
      },
    ]);
  }

  /** @returns This person's card in `round` after every change, or `null` before they vote. */
  public watchMine(roomId: string, round: number, uid: string): Observable<string | null> {
    return this.store
      .watchDocument(STORE_PATHS.vote(roomId, round, uid))
      .pipe(map((fields) => (fields === null ? null : FieldReader.textOrNull(fields, 'value'))));
  }

  /**
   * Every card of a revealed round. Only subscribe once the round is revealed; before that the
   * rules refuse the read.
   *
   * Retries a refused read a few times: the moderator's tab shows its own flip before the server
   * has stored it, so the first read can arrive while the round is still closed.
   */
  public watchRound(roomId: string, round: number): Observable<RoundVotes> {
    return this.store.watchCollection(STORE_PATHS.votes(roomId, round)).pipe(
      map(
        (documents) =>
          new Map(
            documents.flatMap((item) => {
              const card = FieldReader.textOrNull(item.fields, 'value');
              return card === null ? [] : [[item.id, card] as const];
            }),
          ),
      ),
      retry({ count: ROUND_VOTES_RETRIES, delay: ROUND_VOTES_RETRY_MS }),
    );
  }
}
