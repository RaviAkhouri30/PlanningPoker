# 02 · Design — Rate limits

Decision and alternatives: [ADR-0015](../../architecture/adr/0015-usage-limits.md). Documents:
[data model](../../architecture/data-model.md#usage-limits-adr-0015). Flow:
[The daily pause](../../architecture/sequence-diagrams.md#the-daily-pause).

- **Port:** `IRealtimeStore` gains `StoreWriteKind.Merge` (create or change some fields) and the
  `Increment` sentinel, mapped to the SDK's `set(…, { merge: true })` and `increment()` in
  `core/backends` only. Failed calls become a `StoreError`; `StoreErrorKind.Denied` means the rules
  refused (`isRefused`).
- **Counters:** `counter-writes.ts` (`countIn`, `countOut`) builds the counter write that goes into
  the same commit as a seat or a story: `ParticipantsService.join/leave`, `StoriesService.add`,
  `ModerationService.remove`, and the room's creation.
- **Room quota:** `room-quota.util.ts` reads `guests/{uid}`, checks the limits as the rules do
  (`RoomLimitError`), and builds its write. `RoomsService.create` reads it once, then commits.
- **States:** `RoomStatus.Paused` and `JoinStatus.Paused` show a notice; refused actions show a toast
  (`USAGE_MESSAGES`, `ROOM_MESSAGES.actionRefused`). The landing page names the room limit reached
  (`createFailure`). Adding a story past 200 stops in the app first.
- **Functions:** `watchUsage` = `checkUsage` (decide) + `measureUsage` (Cloud Monitoring) +
  `FirebaseRulesGate` (release rules), each a small class or function behind an interface, so the
  decision is tested on the emulator with a fake gate. `deleteInactiveData` also deletes old quotas.
