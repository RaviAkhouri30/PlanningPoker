# 03 · Construction — Security audit 2 fixes

Design: [02-design.md](02-design.md). Decision record: ADR-0017. Branch `fix/security-audit-2`,
made from the 1.14.1 commit (`fix/security-audit`), which isn't merged yet.

## Increments

1. **Leaver erase** (`functions/`): `eraseVotes` queries `collectionGroup('votes')` by `roomId`
   and `uid`. The constants live in `cleanup.constants.ts`, and the emulator seed writes both
   fields. A new test proves that the erase no longer walks the rounds: a vote without the fields
   stays.
2. **Room deletion helper**: `room-deletion.ts` (`deleteRoomWithMarker`) is extracted from
   `inactive-rooms.ts` and shared with the legacy job.
3. **Legacy retirement**:
   - `legacy-rooms.ts` (`isLegacyRoom`, `deleteLegacyRooms`, `retireOptions`).
   - The entry point `scripts/retire-legacy-rooms.ts`, with `npm --prefix functions run
retire:legacy -- --project <id> [--yes]`.
   - Rules: `currentRoomId`, and the code format on `roomCodes` get.
   - App: `isCurrentRoomId`, the guard, the join view model, My rooms (a retired card, backups),
     the removal service, and 8-character codes only.
4. **Seat limiter**:
   - Rules: `editAllowed`, a `changedAt` stamp on own and moderator updates, empty updates
     refused, and vote writes and deletes tied to the seat stamp.
   - App: `seatChanged()`, `VotesService` (`uid`, `roomId`, `changedAt`) and
     `ParticipantsService` (rejoin, role).
   - Pacing: `VotePacer` in `RoomCommands`.
5. **Docs**: ADR-0017, `data-model.md`, `sequence-diagrams.md`, `THREAT-MODEL.md` (I6, I7, I13,
   N1), CHANGELOG, and version 1.14.2.

## Decision log

| Date       | Decision                                                                                                 | Why                                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 2026-12-16 | A new seat is created **without** `changedAt` (the design stamped it)                                    | A stamp at creation refused a vote within 1 s of joining, which the e2e journeys and quick players do |
| 2026-12-16 | The vote decides cast or retract when it runs, not when it is tapped                                     | Pacing can delay a write, and a card tapped twice must still toggle against the state at write time   |
| 2026-12-16 | `VotePacer` skips the timer when no wait is due, and measures the gap from the end of the previous write | The first vote goes out at once; the server stamped the previous write no later than its end          |
| 2026-12-16 | A waiting vote is dropped when the cards flip                                                            | The rules would refuse it anyway; the queue re-reads the state and skips it                           |
| 2026-12-16 | Legacy links are stopped by `roomMemberGuard` and the join view model, not the room view model           | The guard already sends a non-member to `/join`, which shows "room not found" without a read          |
| 2026-12-16 | Retired rooms stay listed in My rooms, marked "retired", without Open or CSV                             | Users see what happened; Forget clears them from the browser with no write                            |
| 2026-12-16 | `retire:legacy` is a script the owner runs, outside coverage                                             | Adds no deployed surface; its logic (`legacy-rooms.ts`) is fully tested                               |
| 2026-12-16 | `F-05abfea6df` recorded as `N1` in the threat model                                                      | The next audit won't report it again, but it still looks for amplification (W4)                       |
| 2026-12-16 | Version set with `npm version --no-git-tag-version`                                                      | `release:patch` commits and tags; the owner makes the commit                                          |
