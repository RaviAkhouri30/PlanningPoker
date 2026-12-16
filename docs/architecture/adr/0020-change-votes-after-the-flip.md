# ADR-0020: Changing a vote after the flip, as a room setting

- **Status:** Accepted
- **Date:** 2026-12-16
- **Version:** 1.16.0

## Context

Before 1.16.0 a card was locked once the cards turned over. The discussion after the flip often
changes someone's mind, and the moderator then had to start the round again ("Vote again") just
to let one person move their card. The owner asked for a setting: votes may change after the
flip, but never once the estimate is settled. It was first planned off by default; on review the
owner asked for it on by default, and remembered in the browser like the other room settings.

Votes are secret until the flip because of `firestore.rules` (ADR-0008), so the rules, not the UI,
must also decide when a card may still change.

## Decision

1. **A room field, on by default.** `changeAfterFlip` (bool, optional, off when missing) on
   `rooms/{roomId}`. Only the moderator changes it, from Room settings → Voting ("Allow changing
   votes after the flip"). A new room starts with it on, unless this browser's moderator turned it
   off last time: the choice is remembered with the other room defaults (`RoomDefaultsService`).
   The create rule accepts the field as a yes or no; rooms from before 1.16.0 read it as off.
2. **Rules split the vote's create and update.** `create` still needs an open round. `update`
   is allowed in an open round, or after the flip when all of these hold: the room has
   `changeAfterFlip`, the vote is for the current round, the round is revealed, a story is still on
   the table, and the round's marker (`rounds/{round}`) is for that story. All the usual vote
   checks still apply (a player, a card of the deck, the seat's `votedRound` and the one change a
   second limit). `delete` stays open-round only, so a card can't be taken back after the flip.
3. **Settling locks it.** Accepting an estimate clears `activeStoryId` and moves the round on, so
   the old round's votes fail both conditions. Stopping voting does the same.
4. **The moderator is told.** `VoteChangeNotices` compares the round's face-up votes with the last
   ones in the moderator's tab and toasts "Leo changed 3 → 5". The results on the mat recompute
   from the live votes.

## Consequences

- No first vote after the flip: someone who didn't vote stays "No vote" for that round.
- After the flip the results take the mat, and a voter's cards are one page away on the mat's
  pager ("Your cards"), so the change of mind never crowds the results.
- The setting can be turned on after the flip; the cards unlock at once for those who voted.
- The rules tests (`change-after-flip.rules.spec.ts`) cover each allow and deny, and the
  two-browser Firebase journey changes a guest's card after the flip.
- `firestore.rules` changes, so the rules deploy goes out with the release (CI deploys them on
  merge to `main`, ADR-0013).
