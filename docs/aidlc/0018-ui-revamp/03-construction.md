# 03 · Construction — UI revamp

Built on `feat/ui-revamp` from the approved round-7 design (`02-design.md`, `archive/round-7/`).
Each increment ends with `npm run verify`; increments that change the UI also run `npm run e2e`.

## Increments

| #   | Increment                 | What changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Foundations               | Tokens for the white table, mat, seat-empty, outlier, stock and skeleton (light and dark); the fixed table geometry as Sass tokens; `squircle` mixin; icons `more-horizontal` and `settings`; shared `app-menu` (WAI-ARIA menu button) and `app-skeleton`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2   | The room                  | `room-table` (fixed geometry, seats by `seatRows`, the mat by phase), `table-seat` + `seat-card`, `table-welcome`, `round-status`, `results-panel` (stats, piles, verdict) + `settle-estimate`, `round-bar`, `control-panel` with `card-picker`, `facilitator-note`, `round-tools`; `room-rail` with `stories-list`, `story-row` (⋮ menu) and `people-list`; `room-header` (presence, timer ring, gear, ⋯ menu); `room-settings` in `app-sheet`; shared `app-segmented`, `app-sheet`, `appPlace`; the tour rewired (rail tabs, voters-only cards step, v4). Removed: `poker-table`, `card-deck`, `players-panel`, `stories-table`, `story-actions`, `story-status-menu`, `story-header`, `custom-estimate`, `moderator-controls`                                                                                                                                                                                                                                                                                                              |
| 3   | Loading                   | `room-skeleton` (shared: the room drawn in place, with the saved room name when known) shown by the room page while it loads and by the app-level `pending-room` overlay while the router checks the seat; `join-skeleton` (room preview and join form in place); `create-steps` on the landing form (signed in → set up → opened, one live status line); `roomIdInUrl` (room id from a URL) and the `$z-loading` layer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 4   | Landing, legal, My rooms  | Hero: the mockup's headline and lede, no badge, no fade-in, the form locked (`inert`) while the steps run; `hero-stage` rebuilt as the room's white table on a loop (cards wait, turn over, piles, figures and verdict) with `hero-seat`, the join toasts in the room's style; "How it works" numbered by small hands of cards; "Features" as one wide smart-voting panel with vote bars, then plain rows; no section kickers or `.eyebrow`; the account card quieter; sections and the closing band on one left edge. Legal pages: `legal-toc` (sticky contents on desktop), a 68-character column, "Last updated" under the title. My rooms: cards in a grid (Open primary on the most recent, Back up and Forget in ⋮ through `roomMenu`), the browser-data note as one line ending in "Back up all as CSV", a "Start a new room" tile                                                                                                                                                                                                     |
| 5   | Change after the flip     | `changeAfterFlip` on the room (ADR-0020): the rules split the vote's `create` (open round) and `update` (open round, or after the flip while the room allows it and its story is on the table); `ModerationService.setChangeAfterFlip`, `RoomCommands.toggleChangeAfterFlip`, `RoomView.changingAfterFlip`; the Room settings switch; the card panel's "Changed your mind?"; `VoteChangeNotices` toasts the moderator "Leo changed 3 → 5"; 9 rules tests and a two-browser journey                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 6   | Hold to delete            | Shared `hold-button`: fires after `HOLD_TO_CONFIRM_MS` (1.5 s) held with the pointer, Enter or Space; letting go, sliding off or leaving cancels and it says "Hold until it fills". My rooms' "Hold to delete permanently" and "Hold to leave permanently" use it (owner's request, 2026-12-17); the dialog's buttons stack on a phone                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 7   | Cards on the mat, delight | Owner's review (2026-12-17). Your cards move from the panel under the table onto the mat, as a second page beside the round: `MatPager` (view model helper: pages, the page by moment, the person's choice) and `mat-pager` (arrows, tablist of dots with the active page named). The round tools (Reset timer, Clear votes, Skip story, Stop voting) move into the round bar's second row, or beside the room name before a story; `control-panel` and `facilitator-note` are removed. Pearl cards (`pearl-face` mixin, sheen tokens) that zoom and tilt on hover, squash when pressed, and wobble ±10° when picked; shared `sparkles` (random stars and glints through `appSpark`) on a pick, on the flip (with the vote piles popping in) and in `settle-burst`, the "Settled at n" moment `SettleCelebration` shows everyone on an accept. Settings remembered in this browser, "I vote too" included; changing votes after the flip on by default (the create rule accepts it). The sheet closes on a backdrop click (`appLightDismiss`) |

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
- **The sheet closes on a backdrop click** (owner's request in increment 7). Lint forbids a click
  handler in a template on a non-interactive element, so `appLightDismiss` listens from the
  `<dialog>`'s host: a press that starts and ends on the dialog itself (its backdrop) closes it; a
  drag from a field to outside doesn't. Escape and × still work.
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
- **Changing a vote after the flip is on by default** (owner's review, increment 7; first built off
  and per room). A new room starts with it on unless this browser turned it off last, and the
  create rule now accepts the field. A first vote after the flip stays refused, and so does taking
  a card back.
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
- **Cards on the mat, one page at a time.** The mat never changes size, so the round and a voter's
  cards share it as pages, with a pager (arrows and dots, a WAI-ARIA tablist; the active dot names
  its page). The page follows the moment: a new round opens on the cards, the flip on the results.
  The person's own choice holds until the round or its phase changes. The `linkedSignal` compares
  its key itself, because Angular re-runs its computation whenever anything the source reads
  changes.
- **The first vote lands before the mat moves.** The mat moves to the round (where the moderator's
  Reveal is) only `CARD_LANDING_MS` (750 ms) after a first vote, so the pick's wobble and sparkles
  are seen. It's a stream (`MatPager.follow`, `switchMap`), so a flip or a vote taken back in that
  time cancels the move. It lands just after the 700 ms auto-reveal wait.
- **The facilitator note is gone.** "I vote too" lives in Room settings with the other switches;
  the round status still tells a watcher that the players vote.
- **"I vote too" is remembered.** The moderator's last choice (from the landing form or the
  settings switch) becomes this browser's default (`moderatorVotes`, not a room field). A first room
  still facilitates, as the owner's rule says.
- **Pearl in both themes.** The cards are pearl on the dark table too (a shade softer), like real
  cards on felt; the picked card turns indigo, so the choice never rests on colour alone (badge,
  lift and the "Your vote" chip too).
- **Sparkles are random, and decorative.** Colours, angles, reaches, sizes and delays come from the
  `RANDOM` token, so each burst differs; the burst is `aria-hidden`, its sparks are hidden at rest,
  so reduced motion shows none. The settle moment is a `role="status"` overlay that lets clicks
  through, opaque so the room changing underneath (the next story, the welcome) doesn't show.
- **Shared keyframes are global.** `card-wobble` and `check-pop` moved to `styles/_motion.scss` (as
  `rise` and `pulse` are in `_base`): the card picker's styles had grown to 4.68 kB, over the 4 kB
  budget. With them out, the redundant reduced-motion transition rule dropped (the global rule
  already stops transitions) and a plain radius on the inner frame, it's back under 4 kB.
- **The phone keeps the hint line**, cut to one line: a phone user saw "Time's up" without the
  reason (found by the mobile e2e run).
- **The theme has its own button again** (owner's request): `theme-toggle` sits in the room header
  beside the gear, and the "⋯" menu keeps only Add story, My rooms and the tour. On a phone the
  timer drops its ring and the gaps tighten, so the room's name still fits.
- **Tools as purple pills with colour badges** (owner's request): accent-tint pills that fill with
  the accent on hover; each icon sits on its own badge (`tool-reset` red, `tool-clear` amber,
  `tool-skip` teal, `tool-stop` pink, in both themes) so the four tell apart at a glance. The round
  bar puts the steps at the end of the title's row and the tools at the end of the second row, so
  neither wraps onto a third.
- **Pearl, settled on a clean white** (owner's requests: lighter, then warm, then "nice white"): a
  white face fading to `#f5f5ff`, with the owner's own sheen (`#e3dee0` and `#c9d5ff`, tuned in the browser), and the lavender edge kept
  so the cards still belong to the site's purple.
- **White tool text in dark mode** (`tool-text`): on the deep purple pill white reads best; in light
  mode the text stays the accent, since white on the pale pill would fail contrast.
