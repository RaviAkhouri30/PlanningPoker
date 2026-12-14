# 01 · Inception — Voting controls and story management

Requested by the owner on 2026-12-01, with clarifications the same day:

- "Do not auto start voting; users can add multiple stories, and a prominent button starts voting,
  which changes to Stop voting once voting has started."
- Stop voting **cancels the round**: the story stays to be voted on later, its status goes back to
  "To estimate", until someone deletes it.
- **Edit** and **Delete** icons on each story, and a **⋮** icon to set its status by hand: every
  status except "Voting" and "Estimated" (e.g. dropped or declined).
- After an estimate is accepted or a story skipped, **wait for Start**, unless the moderator turns
  on an **"Auto-start next story"** toggle (off by default). The first story never starts on its
  own.
- **"Lock voting at time up" off by default**, and the moderator's preferences kept in the
  browser.
- A clearer, accessible background colour for the header's **My rooms** button, different from
  Invite.

## User stories

1. As a moderator, I add every story for the session first, and nothing starts until I press
   Start voting.
2. As a moderator, I can stop a round that started by mistake; the cards played are thrown away
   unseen and the story waits for a later vote.
3. As a moderator, I fix a story's key, title or notes, delete one, or mark it Needs info,
   Blocked, Deferred, Split, Skipped or Dropped without voting on it.
4. As a moderator, I choose whether the session flows on to the next story by itself.
5. As a moderator, my next room starts with the settings I chose last time in this browser.
6. As anyone in the room, I see what is up next and that we are waiting for the moderator.
7. As anyone, I can find My rooms in the room header at a glance.

## Acceptance criteria

- Adding stories never opens a round; the header shows "Up next" and, for the moderator, a large
  **Start voting** button; others read "Waiting for the moderator to start voting".
- While a round runs (or its cards are flipped), the same button reads **Stop voting**. It moves the
  round on with no story on the table and puts the story back to "To estimate". The dropped
  round is never revealed, so its cards stay secret, and the rules refuse votes while no story is
  on the table.
- Accept and Skip clear the table; with **Auto-start next story** on, they open a round on the
  next story to estimate instead. Adding a story never starts one, even with auto-start on.
- Each story row has Vote, Edit, Delete (asks first) and ⋮, which offers To estimate, Needs info,
  Blocked, Deferred, Split, Skipped and Dropped. Setting a status on the story on the table ends
  its round. Settled statuses (estimated, skipped, split, dropped) move to the Completed tab.
- New rooms start with the lock off and auto-start off, or with this browser's last choices of
  deck, auto-reveal, auto-start, join role, countdown and lock.
- My rooms uses a teal background with AA contrast in light and dark themes.
- Rules: every new allow and deny tested; unit coverage ≥ 90 %; e2e on desktop and mobile with
  axe scans of the new states.

## Units of work

1. Model: story statuses, `autoStartNext`, `RoomView.upNext` / `autoStartAfter`.
2. Services: `ModerationService.stop / setStatus / remove`, `settle` with an optional next story,
   `StoriesService.edit`, no activation on add.
3. `firestore.rules`: statuses, `autoStartNext`, votes only with a story on the table.
4. Commands: `StoryCommands` (split out of `RoomCommands`), room settings remembered.
5. UI: story header button, poker table "Ready to vote", story actions, status menu, edit and
   delete dialogs, auto-start switch, teal My rooms.
6. Tests, docs, version 1.12.0.

## Risks & open questions

- "Declined" is folded into **Dropped** (won't be done); a separate "Declined" is a one-line
  addition to the enum, the labels and the rules if the team wants both.
- A status set by hand clears the story's estimate, since only a vote produces "Estimated".
- Existing rooms keep their own lock setting; only new rooms start with it off.
- Room settings are remembered per browser only (guests have no account, ADR-0007).
