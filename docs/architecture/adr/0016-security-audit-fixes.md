# ADR-0016: Fixes from the security audit of 1.14.0

- **Status:** Accepted (not deployed yet)
- **Date:** 2026-12-15
- **Version:** 1.14.1

## Context

A read-only security audit of 1.14.0 (unit review of all 325 files, second checks, cross-unit,
history and dependency passes) found no critical, high or medium defect, and five low ones. The
owner asked for all five to be fixed.

## Decision

1. **A deleted room can't be recreated before it is erased.** Deleting `rooms/{id}` leaves its
   people and votes until `eraseDeletedRoom` runs, a few seconds later. In that gap, a former
   member could create a room with the same id as its moderator, flip its old unrevealed rounds,
   and read the secret votes (ADR-0008). Now the moderator's delete batch also writes
   `deletedRooms/{id}` (the rules require it), and so does the daily clean-up. Creating a room is
   refused while that mark exists, and while the creator still has a seat under the id. The
   function removes the mark last, after everything under the room is gone.
2. **A monthly cap on Firestore use.** Each daily pause can overshoot by the minutes Google's
   figures lag (ADR-0015), and the app reopened every day, so a month of attacked days could pass
   the ₹1000 budget. `watchUsage` now also measures the billing month (Pacific time, as Cloud
   Billing counts it) and stays paused until the next month past `MONTHLY_UNIT_LIMIT` (15 million
   units, about ₹450). The owner's `open` still lifts it for a day.
3. **CSV formula defusing looks past leading spaces and control characters**, and catches the
   full-width signs `＝ ＋ － ＠`, which some spreadsheets read as formulas.
4. **Longer room codes and ids.** The code is the only key to a room and anyone signed in may look
   one up, so it is now 8 characters (`X7K2-92QP`, 31^8 ≈ 850 billion) instead of 6 (887 million).
   The random part of a room id is 12 characters instead of 6. At the most reads the daily pause
   allows, guessing finds no room in practice. Rooms made before keep their 6-character code and
   id, and both still work.
5. **Counters only while their room exists.** A seat deleted during the erase could recreate
   `counters/people` under an erased room, where nothing would delete it. Counter writes now need
   the room, and a seat in a deleted room is given up without a counter.

## Alternatives

- **Erase votes before the room document goes.** The client can't (the rules hide votes), and a
  function first would leave the room visible while it is being erased.
- **Limit code lookups in the rules.** Rules can't count reads; only a longer code helps.
- **A separate link token instead of a longer id.** Changes every link and the data model for the
  same gain.

## Consequences

- Forgetting a room as its moderator writes two documents instead of one; the clean-up the same.
- Tabs opened on 1.14.0 can't delete a room until they reload (the rules need the mark).
- New room links are 6 characters longer, and new codes 2 characters longer. The join form takes
  both lengths.
- `watchUsage` makes 8 Monitoring API calls every 5 minutes instead of 4: about 70,000 a month,
  within the free allowance.
- A month that reaches the cap keeps every room closed until the first of the next month (Pacific
  time) unless the owner lifts it day by day.
