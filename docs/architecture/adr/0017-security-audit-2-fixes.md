# ADR-0017: Fixes from the second security audit (1.14.1)

- **Status:** Accepted (not deployed yet)
- **Date:** 2026-12-16
- **Version:** 1.14.2

## Context

A second read-only audit, of 1.14.1, found one medium defect and one low one. It also confirmed
three findings that the diff review of 1.14.1 had kept open:

- **F-2e0727ecb2 (medium):** `eraseLeaversVotes` listed every round of the room and read the
  leaver's vote in each, about 2N reads per leave. A guest who joins and leaves in a loop makes the
  owner pay for every round on each leave, while paying almost nothing themselves.
- **F-dc0e22dec9 and X-85a27877d5 (low):** rooms from before 1.14.1 keep their 6-character code
  and id, so they can still be found by guessing.
- **F-c4ec1d9ac0 (low):** seat edits and vote changes had no rate limit, so one guest could write
  as fast as their connection allowed.
- **F-05abfea6df (medium):** every guest's reads count toward the one shared usage pause, so one
  guest can close every room for the day.

## Decision

1. **The leaver erase queries the leaver's own votes.** Each vote now stores `uid` and `roomId`,
   and the rules require both. `eraseVotes` runs a collection-group query on `votes` with
   `roomId == R` and `uid == U`, using a new composite index. The work is now the number of votes
   the leaver cast, so the owner never pays for more than the attacker wrote. The "cast before the
   current `joinedAt`" rule and the `lastUpdateTime` precondition are unchanged.
2. **Legacy rooms are retired, not migrated.** This was the owner's choice, and the data loss is
   accepted. The rules refuse to `get` or create a room, or read or create a seat, unless the id
   has the current form (`<slug>-<12 random>`). They also refuse to `get` a code unless it is
   `XXXX-XXXX`. A one-off job that the owner runs (`retire:legacy`, a dry run by default) deletes
   each legacy room with the same marker batch as the daily clean-up. `eraseDeletedRoom` then
   erases the rest. The app shows a legacy link as "room not found" without a read. My rooms shows
   it as retired, and Forget removes it from the browser only.
3. **Each seat may change at most once per second.** A seat field `changedAt` must be set to the
   request time on every change other than presence, at least 1 s after the previous change. Each
   vote write or delete needs such a seat change in the same batch. A write that changes nothing is
   refused. New seats are created without `changedAt`, so a guest can vote right after joining.
   Seats from before have none, and their first change passes. The app paces vote writes
   1,100 ms apart, inside the existing `concatMap` queue, so fast card changes arrive in order
   instead of being refused.
4. **The shared pause is accepted (F-05abfea6df).** Rules can't count reads per user, so every
   read counts toward the one daily or monthly pause. App Check and the per-guest write limits
   (ADR-0015 and this ADR) bound the risk. The monthly cap knowingly trades availability for the
   budget. A per-guest read quota would need reads to go through a backend, which is a separate
   feature. The moderator's room-setting writes stay unlimited. They aren't amplified: each costs
   the owner what it costs the moderator, and the pause bounds them.

## Alternatives

- **Cap the rounds per room.** A cap of R still costs 2R reads on every leave, and it limits long
  sessions.
- **Migrate legacy rooms to new ids and redirect.** This would keep the data, but it adds a
  migration and a redirect path for a few rooms. The owner chose to wipe them.
- **Separate limits for votes and seat edits.** That means two fields and two rules for the same
  guest. One limiter covers both.
- **Stamp `changedAt` on seat creation.** That would refuse a vote within 1 s of joining, which
  happens often in tests and with quick players.

## Consequences

- Members of a legacy room lose it as soon as the rules deploy, before the job erases it. The
  release note asks teams to export a CSV backup first.
- 1.14.1 and 1.14.2 must go live together. Only then do votes without `uid` or `roomId` exist only
  in legacy rooms, which the job erases.
- Until the new index is built (minutes), `eraseLeaversVotes` fails and retries.
- A player who changes their card several times within a second sees each change applied about
  1 s apart. A second profile or role change within 1 s is refused with the usual error toast.
- Tabs left open on an older version can't vote or edit until they reload.
