import { inject } from '@angular/core';
import { type Participant } from '@shared/models/participant.model';
import { type Room } from '@shared/models/room.model';
import { ToastService } from '@shared/services/toast.service';
import { firstNameOf } from '@shared/utils/display.util';
import { ROOM_MESSAGES } from '../models/room-messages.constants';
import { type RoundVotes } from '../services/votes.service';

/**
 * Tells the moderator when someone changes their card after the flip ("Leo changed 3 → 5"), so a
 * late change of mind is never missed before the estimate is settled. The first face-up list of a
 * round is what the flip showed, so it announces nobody. Built in the view model's injection
 * context.
 */
export class VoteChangeNotices {
  private readonly toast = inject(ToastService);
  private known: { readonly round: number; readonly votes: RoundVotes } | null = null;

  /**
   * Compares the round's face-up cards with the last ones and announces each change.
   * @param room The room now, or `null` once it is gone.
   * @param votes The round's cards, face up only after the flip.
   * @param people Everyone in the room, for their names.
   * @param myUid The person on this page: only the moderator is told, and never about themself.
   */
  public see(
    room: Room | null,
    votes: RoundVotes,
    people: readonly Participant[],
    myUid: string | null,
  ): void {
    if (room === null) {
      this.known = null;
      return;
    }
    const before = this.known?.round === room.round ? this.known.votes : null;
    this.known = room.revealed ? { round: room.round, votes } : null;
    if (before === null || room.moderatorUid !== myUid) {
      return;
    }
    const changes = this.changes(before, votes, people, myUid);
    if (changes.length > 0) {
      // The toast shows one message at a time, so changes that land together share one.
      this.toast.show(changes.join(ROOM_MESSAGES.nameSeparator));
    }
  }

  /** "Leo changed 3 → 5" for each named player, other than me, whose card is not what it was. */
  private changes(
    before: RoundVotes,
    votes: RoundVotes,
    people: readonly Participant[],
    myUid: string | null,
  ): string[] {
    return (
      [...votes]
        .filter(([uid, card]) => uid !== myUid && (before.get(uid) ?? card) !== card)
        .map(([uid, card]) => ({ name: this.nameOf(uid, people), from: before.get(uid), to: card }))
        // A seat that has already left has no name to announce.
        .filter((change) => change.name !== '')
        .map(
          (change) =>
            `${change.name}${ROOM_MESSAGES.changedVoteInfix}${change.from ?? ''}${ROOM_MESSAGES.changedVoteArrow}${change.to}`,
        )
    );
  }

  private nameOf(uid: string, people: readonly Participant[]): string {
    return firstNameOf(people.find((person) => person.uid === uid)?.displayName ?? '');
  }
}
