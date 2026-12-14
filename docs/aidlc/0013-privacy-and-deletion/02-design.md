# 02 · Design — Privacy and deletion

Decision and alternatives: [ADR-0014](../../architecture/adr/0014-deletion-and-retention.md). Flow:
[Forget a room](../../architecture/sequence-diagrams.md#forget-a-room).

- **Terms:** `TermsService` (accepted version, per browser); `terms-check` is the shared box, on the
  hero form, the closing band and the new `join-terms` step. `JoinStatus.Terms` comes before the room
  loads, because loading it signs the visitor in. Someone who already has a seat goes straight back.
- **Forget:** `RoomRemovalService` returns what happened (`RoomRemoval`): deleted, left, already gone,
  or not signed in as that guest any more. The last one leaves a lasting note with the contact address.
- **Room page:** stops listening once the room is gone, so people inside see "This room doesn't exist"
  instead of an error when their seat is erased a moment later.
- **Fonts:** `@fontsource-variable/inter` and `@fontsource-variable/space-grotesk`, bundled.
- **Functions:** `functions/`, RxJS inside, tested against the emulators.
