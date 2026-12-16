# 03 · Construction — UI revamp

Built on `feat/ui-revamp` from the approved round-7 design (`02-design.md`, `archive/round-7/`).
Each increment ends with `npm run verify`; increments that change the UI also run `npm run e2e`.

## Increments

| # | Increment | What changed |
| - | --------- | ------------ |
| 1 | Foundations | Tokens for the white table, mat, seat-empty, outlier, stock and skeleton (light and dark); the fixed table geometry as Sass tokens; `squircle` mixin; icons `more-horizontal` and `settings`; shared `app-menu` (WAI-ARIA menu button) and `app-skeleton` |
| 2 | The room | `room-table` (fixed geometry, seats by `seatRows`, the mat by phase), `table-seat` + `seat-card`, `table-welcome`, `round-status`, `results-panel` (stats, piles, verdict) + `settle-estimate`, `round-bar`, `control-panel` with `card-picker`, `facilitator-note`, `round-tools`; `room-rail` with `stories-list`, `story-row` (⋮ menu) and `people-list`; `room-header` (presence, timer ring, gear, ⋯ menu); `room-settings` in `app-sheet`; shared `app-segmented`, `app-sheet`, `appPlace`; the tour rewired (rail tabs, voters-only cards step, v4). Removed: `poker-table`, `card-deck`, `players-panel`, `stories-table`, `story-actions`, `story-status-menu`, `story-header`, `custom-estimate`, `moderator-controls` |
| 3 | Loading | `room-skeleton` (shared: the room drawn in place, with the saved room name when known) shown by the room page while it loads and by the app-level `pending-room` overlay while the router checks the seat; `join-skeleton` (room preview and join form in place); `create-steps` on the landing form (signed in → set up → opened, one live status line); `roomIdInUrl` (room id from a URL) and the `$z-loading` layer |
| 4 | Landing, legal, My rooms | Hero: the mockup's headline and lede, no badge, no fade-in, the form locked (`inert`) while the steps run; `hero-stage` rebuilt as the room's white table on a loop (cards wait, turn over, piles, figures and verdict) with `hero-seat`, the join toasts in the room's style; "How it works" numbered by small hands of cards; "Features" as one wide smart-voting panel with vote bars, then plain rows; no section kickers or `.eyebrow`; the account card quieter; sections and the closing band on one left edge. Legal pages: `legal-toc` (sticky contents on desktop), a 68-character column, "Last updated" under the title. My rooms: cards in a grid (Open primary on the most recent, Back up and Forget in ⋮ through `roomMenu`), the browser-data note as one line ending in "Back up all as CSV", a "Start a new room" tile |
| 5 | Change after the flip | `changeAfterFlip` on the room (ADR-0020): the rules split the vote's `create` (open round) and `update` (open round, or after the flip while the room allows it and its story is on the table); `ModerationService.setChangeAfterFlip`, `RoomCommands.toggleChangeAfterFlip`, `RoomView.changingAfterFlip`; the Room settings switch; the card panel's "Changed your mind?"; `VoteChangeNotices` toasts the moderator "Leo changed 3 → 5"; 9 rules tests and a two-browser journey |
| 6 | Hold to delete | Shared `hold-button`: fires after `HOLD_TO_CONFIRM_MS` (1.5 s) held with the pointer, Enter or Space; letting go, sliding off or leaving cancels and it says "Hold until it fills". My rooms' "Hold to delete permanently" and "Hold to leave permanently" use it (owner's request, 2026-12-17); the dialog's buttons stack on a phone |

## Decisions & deviations from design

- **Menu entries are data.** `app-menu` takes `MenuEntry[]` (action, group of radio choices,
  separator) and emits the picked id, so the story row, the room header and My rooms share one
  keyboard-complete menu. A status dot is a CSS colour passed with the choice, so the shared menu
  knows nothing about story statuses.
- **Geometry lives in Sass tokens** (`$table-width`, `$mat-width`, `$mat-height`…) rather than
  CSS custom properties: nothing changes them at run time, and Sass keeps them checked at build.
- **Results models are feature models.** `votePiles`, `verdictOf` and `quickPicks` live in
  `features/room/models` (pure functions over `VotingStats`); `VotingStats` gained `lowCard`,
  `highCard`, `medianCard`, `spreadSteps` and `nextUp`, and lost `isOutlier`.
- **A story's round comes from the story.** The round bar shows `story.rounds + 1` while voting
  (`+ 0` once revealed), so a re-vote on the same story reads "Round 2".
- **The sheet has no backdrop click.** Lint forbids a click handler on a non-interactive element;
  the sheet closes with its × button or Escape, like the other dialogs.
- **My rooms from the room** goes through `RoomCommands.openMyRooms()` (the router), because it is
  now a menu item, not a link.
- **The settle form is a `FormGroup`.** A bare `<form>` with only `ReactiveFormsModule` gets no
  `ngSubmit`; the field sits in a one-control group so Enter and Accept submit.
- **The menu popup is fixed to the viewport** (`appPlace`), measured from its button and re-placed
  on scroll and resize: inside the scrolling rail an absolutely placed popup was clipped (found by
  the tablet and phone e2e runs).
- **Phone seats are compact** (ring 32 px, name 11 px, state 10 px, card 26 × 36 px): the desktop
  seat overflowed the 100 px phone row and the mat covered its card. The phone pot stays, smaller.
- **No contextual alternates.** Inter drew the x of "6x6" in a room link as "×";
  `font-variant-ligatures: no-contextual` on `body` keeps links and codes exact.
- **Start voting waits for a player.** A facilitating moderator alone at the table sees the link
  to share; the two-browser e2e now starts the round after the guest joins (ADR-0019).
- **The room skeleton covers the guard too.** `roomMemberGuard` reads the seat before the room page
  exists, so a skeleton inside the page was never seen; `pending-room` (in `App`) watches router
  events and lays the room skeleton over the page from `NavigationStart` to its end. The skeleton
  moved to `shared` so both can use it.
- **Creating shows its steps, not a spinner.** The landing form replaces the Create button with
  three steps (sign in, set up the room, open it) while it works; one visually hidden status line
  announces the current step, the list itself is `aria-hidden` to avoid repeating it.
- **Skeleton sizes nest under their panel.** A lone class ties with `app-skeleton`'s own
  `:host([data-shape])` sizes, which load later and win; on the dark room preview the ghosts take
  the table's tones so the shine doesn't flash white.
- **The pending-room overlay loads with the shell.** It adds 10 kB to the first download
  (2.7 kB gzipped, about 3 %: 397.82 → 409.99 kB). Deferring the skeleton with `@defer` saved 2 kB
  raw but nothing gzipped (the defer runtime costs what the skeleton does), and would make a deep
  link wait for one more chunk, so it stays eager. The landing still never loads the Firebase SDK.
- **The demo table is the landing's own.** Features never import each other, so `hero-stage` and
  `hero-seat` draw the room's look from the same tokens instead of reusing `room-table`. Its base
  styles are the result (cards face up), so without motion it is a still picture of a flip, not
  the old overlap of "Everyone voted" and the average.
- **Four feature rows, not three.** The design called for three rows; the page keeps all four
  features (auto-reveal, scales, timer and tools, players and spectators) rather than drop one.
- **The hero stage is split** (`hero-seat`): one component was 5.65 kB of styles, over the 4 kB
  budget.
- **Logo mark alone on a phone** on the landing and My rooms too, as in the room: the name, the
  theme button and the main action did not fit in one 358 px row.
- **The legal contents use router links** (`[routerLink]="[]"` with a fragment): a bare `#id`
  resolves against the base href and would open the home page.
- **Changing a vote after the flip is per room.** It is off on a new room and not remembered
  for the next one, because it loosens when a card may change; the moderator turns it on for the
  room in front of them. A first vote after the flip stays refused, and so does taking a card back.
- **The change toast is the moderator's.** Only the moderator acts on a changed card (they settle
  the estimate), so only their tab announces it; the mat's results update for everyone.
- **Assistive technology confirms without the hold.** A screen reader in browse mode activates a
  button with a bare click (no pointer or key press reaches the page), and it can't hold. A click
  that no press led to therefore confirms at once: the dialog has already asked, and the hold is
  there to stop slips of the hand, not to keep anyone out.
- **Leaving holds too.** "Leave permanently" erases the person's seat and votes for good, so it
  takes the same hold as deleting the room.
- **Story deletes stay a click.** The room's "Delete story" dialog keeps its button: a story is
  one row, and the request was for the permanent room delete.
