# 02 · Design — Voting controls and story management

## Domain

- `room.activeStoryId` keeps its meaning: the story **on the table**. `null` now also means
  "between rounds", not only "no stories". `RoomView.upNext` is the story on the table, else the
  first story "To estimate": what the header shows and Start voting opens.
- `StoryStatus` gains `needs-info`, `blocked`, `deferred`, `split`, `dropped`. `Story.isOpen`
  (pending, needs info, blocked, deferred) decides the Active tab and the progress count.
- `room.autoStartNext` (optional bool, off when missing). `RoomView.autoStartAfter` picks the
  next story to estimate only when it is on.

## Writes (one commit each)

| Action              | Batch                                                                     |
| ------------------- | ------------------------------------------------------------------------- |
| Add story           | `stories/{id}` (pending) only                                             |
| Start voting / Vote | story → pending; room: `activeStoryId`, `round + 1`, new `roundStartedAt` |
| Stop voting         | story → pending; room: `activeStoryId: null`, `round + 1`                 |
| Accept / Skip       | story → done or skipped; room: next story or `null`, `round + 1`          |
| Status by hand      | story → status, `estimate: null`; on the table: room as Stop              |
| Delete              | on the table: room as Stop; delete `stories/{id}`                         |
| Edit                | story: `key`, `title`, `description`                                      |

Stopping moves the round on instead of deleting votes: no vote is ever deleted, and a round that
is never revealed keeps its cards secret under the existing rules.

## Rules

- `validNewRoom` / `validRoomChange` accept `autoStartNext` as a bool.
- `validStory` accepts the eight statuses.
- `roundIsOpen` also needs `room.activeStoryId != null`: no vote between rounds.

## Component tree

See [component-tree.md](../../architecture/component-tree.md): `story-header` holds the Start /
Stop button; `stories-table` renders `story-actions` per row and, when open, a
`story-status-menu` row under the story (inline, so it never covers another row's buttons: an
overlay failed the WCAG 2.2 target-size check); `edit-story-dialog` and `delete-story-dialog` are
page-level, driven by `editingStoryId` / `deletingStoryId` in the view state.

Sequence: [sequence-diagrams.md](../../architecture/sequence-diagrams.md), "Start, stop, vote, flip
and settle". Classes: [class-diagram.md](../../architecture/class-diagram.md) (`StoryCommands`,
`RoomDefaultsService`).
