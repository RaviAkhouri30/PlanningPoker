# 01 · Inception — UI/UX revamp and loading skeletons

## Problem / goal

The owner asked for a complete revamp of the UI and UX. They named three problems: the story row's
"⋮" button should open a dropdown; creating or opening a room feels stuck, so people click again;
and the whole experience should feel much better. A walkthrough of 1.15.0 on the Fake backend
(desktop 1440 × 900, phone 390 × 844) found the rest:

| #   | Problem                                                                                                                                                                                | Source      |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | "⋮" on a story opens a full-width "Set status" strip under the row, which pushes the table down. Edit and Delete sit beside it as separate buttons, so each row has 3–4 controls       | Owner       |
| 2   | Creating a room shows only "Creating your room…" on the button while the Firebase SDK downloads, the guest signs in and the room is written: several seconds on a first visit          | Owner       |
| 3   | Opening a room (from the create flow, My rooms or a link) shows only "Opening the room…" until the first snapshots arrive; the join page does the same                                 | Owner       |
| 4   | The room header holds 8 controls (timer, Add story, Invite, My rooms, theme, tour, avatar…). "My rooms" is a green button that matches nothing else. On a phone it wraps to 3 rows     | Walkthrough |
| 5   | The "poker table" is a tall card with one floating seat ("You") and the deck inside it. 13 cards wrap to 2 rows on desktop and 4 rows on a phone, leaving "100", "?" and "☕" orphaned | Walkthrough |
| 6   | "Now estimating" is a separate card from the table, with a big red "Stop voting" button that looks like an error                                                                       | Walkthrough |
| 7   | Moderator controls show 4 action buttons and 6 settings at all times. On a phone they sit below the stories, so the moderator scrolls past the backlog to flip the cards               | Walkthrough |
| 8   | The results (average, distribution, agreement, accept) replace the deck inside the same tall card; on a phone the page is about 2,700 px tall                                          | Walkthrough |
| 9   | My rooms is a plain list with "Forget", "CSV" and "Open" on every row and no loading state                                                                                             | Walkthrough |
| 10  | The landing hero's form fades in after the text, so it looks disabled for a moment                                                                                                     | Walkthrough |

## Design direction (proposed, detailed in 02-design)

1. **The room is a table, not a page of cards.** An oval table sits in the middle with everyone's
   seats around it (avatar, name, a face-down card once they've voted). The middle of the table
   holds the round: the story, the vote count, and the moderator's next action ("Reveal cards",
   "Start voting"). After the flip, the cards turn over in their seats and the results show in the
   middle of the table.
2. **Your hand is docked.** The deck becomes a single row of cards fixed to the bottom of the
   viewport, scrolling sideways on a phone. A picked card lifts. It stays in reach while you read
   the story or the backlog.
3. **One calm header.** Logo, room name with a copyable code chip, a stack of online avatars, the
   timer, "Invite" as the only primary button, and a "⋯" menu for Add story, My rooms, the tour
   and the theme.
4. **Moderator tools where they're used.** Round actions (reveal, clear votes, skip, reset timer)
   sit on the table next to the round. The six settings move into a "Room settings" side sheet.
5. **A real dropdown menu** (`app-menu`, shared). Each story row has "Vote" plus one "⋮" menu:
   Edit, a status submenu or section, and Delete, with arrow keys, Escape and click-outside.
6. **Skeletons, not spinners.** The room page and the join page show a skeleton shaped like the
   real layout (header, table, hand, backlog) while the room loads. Creating a room shows a short
   step indicator ("Signing you in · Setting up the room · Opening it") and the form is locked.
7. **Mobile first-class.** Below 768 px: a compact header, the table on top, the hand docked, and
   the backlog and people behind a segmented control ("Stories · People") instead of one long scroll.

## User stories

- As an organiser, when I create a room I see it being set up step by step, so I know the app is
  working and don't click again.
- As anyone opening a room (new, from My rooms, or a link), I see the room's shape straight away
  while it loads.
- As a player, I see who's at the table and who has voted, and my cards stay in reach.
- As a moderator, the next thing to do is always the most prominent button on the table.
- As a moderator, I change a story's status, edit it or delete it from one dropdown.
- As a moderator, I change room settings without them crowding the round.
- As a phone user, I can vote, follow the round and see results without scrolling past the backlog.
- As a returning guest, My rooms shows my rooms clearly and shows I'm waiting while it loads.

## Acceptance criteria

1. **Dropdown.** "⋮" on a story opens a popup menu anchored to the button (WAI-ARIA menu button:
   `aria-haspopup`, `aria-expanded`, roving focus, ↑/↓/Home/End, Escape returns focus, a click
   outside closes it). It lists Edit, the 7 statuses (current one checked) and Delete (danger).
   The row doesn't move. It flips up when there's no room below.
2. **Create.** After "Create room", within 100 ms the form is inert and a step indicator shows the
   current step. A second click does nothing. On error, the form comes back with the existing toast.
3. **Room loading.** While the room is loading, a skeleton with the real layout's regions shows
   within 100 ms, with `aria-busy="true"` and one `role="status"` "Opening the room…" for screen
   readers. The shimmer stops under `prefers-reduced-motion`. No layout shift when the room
   arrives (CLS ≤ 0.1).
4. **Join loading.** The join page shows a skeleton of the room preview and the form while loading.
5. **My rooms.** Rooms show as cards. "Open" is the primary action, and Forget and CSV move into a
   "⋮" menu. The list is read from this browser, so it shows at once; opening a room goes straight
   to the room skeleton, labelled with the saved room name.
6. **Table.** Every player has a seat around the table: avatar, name, a state (thinking, voted)
   and their own card in front of the seat (revised in design round 6). Spectators and offline
   people are listed in People. With more than 10 people, extra seats collapse into "+N". The
   round's primary action, and after the flip the verdict and settle row, are in the middle of
   the table.
7. **Card panel** (revised in design rounds 4 and 6). All cards of the deck fit in one row on
   desktop (1280 px and up) and wrap into a 5-column grid on a phone, with no scrolling. The
   picked card is raised and `aria-pressed`. Cards are 44 × 44 px or larger.
8. **Header.** No more than 4 visible controls on a phone, all on one row, and every icon button
   has an accessible name.
9. **Settings.** Deck, countdown, lock at time up, auto-reveal, auto-start and "I vote too" are in
   a "Room settings" sheet (a dialog on a phone). The moderator still doesn't vote by default.
10. **Unchanged behaviour.** Every feature and rule from 1.15.0 still works. e2e Page Objects are
    updated, but every user journey still passes. The only data and rules change is criterion 12.
11. **Changing a vote after the flip** (added by the owner, 2026-12-16). Room settings has "Allow
    changing votes after the flip", **off by default**. When it's on, a player can pick another
    card after the flip until the estimate is settled (accepted, skipped or voted again); the
    seat cards, piles and stats update live. When it's off, cards lock at the flip, as today. After the
    estimate is settled, no vote can change, whatever the setting. `firestore.rules` enforces
    both, with rules tests for every allow and deny.
12. **Quality.** WCAG 2.2 AA (axe clean on every page, both themes), Lighthouse Performance ≥ 95 and
    Accessibility 100, the component style budget, 90 % coverage, and 0 lint warnings.

## Units of work

Each unit ships behind the same branch and can be reviewed on its own:

1. **Foundations**: tokens (elevation, motion, radii for the table), a `app-skeleton` primitive,
   and a shared `app-menu` (menu button + popup with keyboard support).
2. **Loading**: the room-page and join-page skeletons and the create-room step indicator.
3. **Story row menu**: replace the inline status strip with `app-menu`. Remove the separate Edit and
   Delete buttons.
4. **Room header**: compact header, presence stack, "⋯" overflow menu.
5. **The table**: white table with seats and their cards, the round in the middle, results and settling in the
   middle after the flip (replaces `story-header`, `poker-table`, most of `moderator-controls`).
6. **The control panel**: today's cards (a 5-column grid on a phone) for players, the round tools
   for the moderator, under the table at its width.
7. **Room settings sheet**: the moderator's settings move into it.
8. **Mobile layout**: the "Stories · People" segmented view.
9. **My rooms, landing and legal pages**: room cards, the hero form shown at once, a refreshed
   landing page (hero, how it works, features, guest vs account, FAQ, closing call to action)
   and readable legal pages.
10. **Vote changes after the flip**: the room field, its setting, the rule, rules tests and the
    two-browser e2e on the emulators.
11. **Specs, e2e, axe, Lighthouse, docs (component tree, data model, ADR-0019), release 1.16.0.**

## Risks & open questions

- **Size.** This is the biggest change since the first room. It touches most room components and
  the e2e Page Objects. Mitigation: units land in order, each with `npm run verify` and `npm run e2e`
  green before the next one starts.
- **A seat for everyone.** A large room (20+) around an oval gets crowded. The "+N" overflow is
  proposed; the full list stays in the People tab.
- **Faster first create**: starting the Firebase SDK download when the visitor first focuses the
  create form would cut the wait. **Declined by the owner (2026-12-16)**: the landing page still
  never downloads the SDK (CLAUDE.md §3). The step indicator and the skeletons carry the wait.
- **Scope**: **everything, decided by the owner (2026-12-16)**. The whole landing page (not only
  the hero) and the legal pages are revamped too. Unit 9 grows accordingly.

## Approval

Approved by the owner on 2026-12-16.

- The owner's rule stays: a moderator doesn't vote by default ("I vote too" is off for a new room).
- **Anchoring**: a vote changed after the flip is made with everyone's cards in view. That's
  why the setting is off by default and the moderator chooses it per room.
- **Scope change**: criterion 12 adds a room field and a `firestore.rules` change, so this
  release also needs `npm run test:rules`, `npm run e2e:firebase` and a rules deploy with the
  owner's OK.
