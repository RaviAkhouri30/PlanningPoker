# 03 · Construction — Voting controls and story management

## Increments

1. Statuses (`story-status.enum`, `story-status.constants`), `Story.isOpen`, CSV labels.
2. `ModerationService` (`stop`, `setStatus`, `remove`, `settle(next)`, `setAutoStartNext`),
   `StoriesService.add` without extra writes, `StoriesService.edit`.
3. `RoomView.upNext`, `RoomView.autoStartAfter`, `storiesFor` on `isOpen`.
4. `RoomDefaultsService` + `parseRoomDefaults` (`planning-poker.room-defaults`); `RoomsService`
   creates rooms from it.
5. `moderatedAction` helper; `StoryCommands` split out of `RoomCommands` (300-line limit).
6. UI components, icons (edit, trash, more, play, stop), teal button tokens.
7. `firestore.rules` and `tests/rules/stories.rules.spec.ts`.
8. E2E: page-object helpers (`startVoting`, `setStatus`, `storyRow`), every journey that votes now
   presses Start voting, new `voting-controls.e2e.ts`.

## Decision log

- **Stop moves the round on** rather than deleting votes: simpler rules, no delete of others'
  votes by the moderator, and the dropped cards stay secret because the round is never revealed.
- **Votes need a story on the table** (rules): closes voting between rounds for real, not just in
  the UI.
- **Status menu inline, not an overlay**: the overlay covered the next row's Vote button and failed
  axe `target-size`; an inline row under the story passes and works the same on phones.
- **Room settings in the browser**, remembered when the moderator changes one, spread into the new
  room's document; per-browser because guests have no account.
- The room tour's text changed (lock off by default, Start voting, the ⋮ menu), so
  `TOUR_SEEN_VALUE` moves to `v3` and moderators see it once more.
