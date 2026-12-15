# 02 · Design — Security audit fixes

Decisions: [ADR-0016](../../architecture/adr/0016-security-audit-fixes.md). Flow:
[Forget a room](../../architecture/sequence-diagrams.md#forget-a-room).

- **Rules:** `deletedRoomPath`, `match /deletedRooms/{roomId}`; `validNewRoom` refuses an id that is
  marked deleted or where the creator still has a seat; the room delete needs the mark; counters
  need `existsAfter(room)`; a seat delete needs no counter once its room is gone; codes `XXXX-XXXX`.
- **App:** `RoomsService.delete` commits the mark; `RoomRemovalService` counts a leaver out only
  while the room exists; `room.constants.ts` lengths; `normaliseRoomCode` takes 6 or 8; `csvCell`.
- **Functions:** `eraseRoom` deletes the mark last; `deleteInactiveRooms` writes it with the delete;
  `checkUsage` takes `{ today, month }`, `usageDay` gives `monthStart`, `MONTHLY_UNIT_LIMIT`.
