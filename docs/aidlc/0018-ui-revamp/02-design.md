# 02 · Design — UI/UX revamp and loading skeletons

Mockups: `mockups/mockups.html`, screenshotted below. They show layout, hierarchy and copy.
Exact spacing comes from the tokens during construction. The mockups and the earlier rounds
(`archive/`) stay on the owner's machine: both folders are git-ignored, so the images below show
only in a local checkout that has them.

## Research

Round 3 started from a look at other estimation tools and at UI writing on calm interfaces, card
games and loading. What it changed:

| Finding                                                                                                                                                                             | Applied as                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Tools hide values until the reveal to prevent anchoring, but show _who_ has voted ([Parabol][parabol], [Kollabe][kollabe-reveal])                                                   | A seat shows a tick ring once its owner voted; the face-down card goes to a pile in the middle   |
| The interesting moment is a scatter, not agreement. Median beats the mean, range shows uncertainty, the mode shows the majority ([Kollabe][kollabe-stats], [Atomic Object][atomic]) | Cards sort into piles by value; the verdict names who to hear from; the median is the suggestion |
| "Close enough" counts: votes one deck step apart can settle after a quick word ([Kollabe][kollabe-disagree])                                                                        | The verdict has three states: everyone agrees, one step apart, spread                            |
| Don't compete for attention you haven't earned: dim the chrome, let the work stand out ([Linear][linear])                                                                           | Quiet header and rail; the table and the hand carry the colour                                   |
| Card values must read at any size; dim input while an action is pending ([card-game UI notes][blackjack])                                                                           | Every card visible, never overlapping; the picker is inert while a vote is being written         |
| Skeletons work for predictable layouts, should show only the main structure, and shouldn't replace real speed ([LogRocket][skeleton])                                               | The room skeleton keeps to header, table, picker and rail; nothing below 300 ms shows a skeleton |

[parabol]: https://www.parabol.co/resources/sprint-poker-meetings/
[kollabe-reveal]: https://kollabe.com/product-updates/automatic-round-reveal
[kollabe-stats]: https://kollabe.com/product-updates/better-voting-statistics
[kollabe-disagree]: https://kollabe.com/posts/planning-poker-disagreements
[atomic]: https://spin.atomicobject.com/never-average-story-points/
[linear]: https://linear.app/now/behind-the-latest-design-refresh
[blackjack]: https://wbcomdesigns.com/web-design-elements-to-craft-the-online-blackjack-experience/
[skeleton]: https://blog.logrocket.com/ux-design/skeleton-loading-screen-design

## Design language

The brand stays: the indigo accent, the two-card logo, Space Grotesk for display and numerals,
Inter for text, the animal avatars and both themes. One element carries the boldness:
**the table**. It's a white surface that fades to a soft grey at the edges, with Apple-style
continuous corners and an inner rail line. Seats face the middle in a row above and a row below
it, as on the home page's demo table, and **each seat has its own card in front of it**: a dashed
outline while the player thinks, an indigo back once they vote, and the value after the flip. The
moderator's place has a round host marker with the two-card logo instead of a card. In the middle
sits a recessed grey **mat** that shows the round: the vote count and Reveal while voting, the
piles, verdict and settle row after the flip. Under the table, one white **control panel** of
the same width holds what you can do: your cards as a player, the round tools as the moderator.
Everything around the table stays quiet.

**Fixed geometry** (owner's rule: the inner table never changes size). Nothing on the table moves
between states, so the flip never shifts the layout:

| Element                   | Desktop                                                                              | Phone (< 768 px)                   |
| ------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------- |
| Story bar                 | 880 px, one line, aligned with the table's edges                                     | full width                         |
| Table                     | 880 × 585 px, 22 px padding so seats clear the rim by 10 px                          | full width × 511 px, 19 px padding |
| Seat row (top and bottom) | 126 px high, up to 5 seats of 120 px                                                 | 100 px high, 3 seats               |
| Seat                      | 40 px avatar, name (cut with an ellipsis), state line (always present), 32 × 44 card | 32 px avatar, 22 × 30 card         |
| Inner table (mat)         | **640 × 283 px**, 24 px padding on every side                                        | full width × 267 px, 14 px padding |
| Control panel             | 880 px wide, 12 px under the table; cards spread to its 20 px padding                | full width                         |
| Vertical rhythm           | 16 px from the header, 12 px between story bar, table and panel                      | 12 px                              |

The inner table's size is set by its fullest state (the moderator after the flip) plus the padding;
every other state centres its content in the same box. `room-table` sets these sizes from tokens
(`--table-w`, `--mat-w`, `--mat-h`, `--seat-row-h`), and a unit test checks that the mat's box is
the same in every `RoomPhase`.

**Corners.** `corner-shape: squircle` gives the table, cards, buttons and menus the continuous
curve of Apple's icons. Chromium supports it today. Other browsers get a smaller ordinary radius
(26 px on the table, 12 px on cards) behind `@supports`, so the shape looks alike everywhere and
never as round as a pill.

**Contrast.** The light table keeps dark text: ink on it is 17:1, the muted text 6:1, and the
accent button's white text 6:1. The dark theme's table is `#1d2029` → `#15171e` with a darker
mat (`#111318`) and light text (≥ 9:1). Card faces stay light so the numbers read the same in both.

| New token      | Light                 | Dark                  | Use                                                                                                                           |
| -------------- | --------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `table-top`    | `#ffffff`             | `#1d2029`             | Table surface, centre of its gradient                                                                                         |
| `table-bottom` | `#f5f6f8`             | `#15171e`             | Table surface, edge                                                                                                           |
| `table-edge`   | `#e3e5ea`             | `#2a2e39`             | Table border                                                                                                                  |
| `mat`          | `#f1f2f5` → `#f5f6f8` | `#111318` → `#13151b` | The recessed mat where votes land (inner shadow)                                                                              |
| `seat-empty`   | `#c9ccd6`             | `#4b5162`             | Dashed empty chair and a seat's empty card (thinking)                                                                         |
| `outlier`      | `#e0a72b`             | same                  | Border on the lowest and highest cards and piles, verdict dot (non-text, ≥ 3:1); text on it uses `#8a5300` on `#fff3dc` (7:1) |
| `stock`        | `#ffffff`             | `#f3f1e8`             | Card faces                                                                                                                    |
| `skeleton`     | `#e6e8ee` → `#f2f3f7` | `#20232c` → `#2a2e39` | Skeleton shimmer                                                                                                              |

The existing dark `table-*` tokens are retired once nothing uses them. The People list's low and
high cards switch from green and red to the same amber, so an outlier looks the same everywhere.

Typographic clean-up, applied everywhere: no ALL-CAPS eyebrow labels ("NOW ESTIMATING", "CARD
DECK", the stories table's column headers) and no "a · b · c" meta strings where layout can carry
the structure. Numbers on cards, the count and the average use Space Grotesk with tabular figures.

Motion: one orchestrated moment, **the flip**. When the cards are revealed, the seats' cards turn
over one after another (staggered 40 ms, 320 ms each), copies slide into their value piles on the
mat, then the verdict and the settle row fade in. A vote turns your seat's card face down. Hovering
a card in the panel lifts it a little. Menus and the sheet open with a 150 ms fade or slide.
Everything else is still. Under `prefers-reduced-motion` the flip becomes a cross-fade and the
skeleton doesn't shimmer.

## Screens

### Room, moderator, round open (desktop)

![Room during a round](mockups/room-voting.png)

- **Header** (one row): logo, room name, the code chip (copies the link), presence stack
  ("6 here"), a timer with a draining ring, Room settings (moderator only), **Invite**, and "⋯"
  (Add story, My rooms, Take the tour, Theme).
- **Story bar**: the key and title, "Story 1 of 3 · Round 1", and a quiet **Vote — Reveal —
  Settle** stepper that shows where the round is. It isn't clickable.
- **The table**: up to 5 seats in the top row and 5 in the bottom row, facing the middle. A seat
  is an avatar in a ring, a name, a state and **a card between the seat and the middle**. Voted:
  "Voted" in green and an indigo card back. Thinking: "Thinking" and a dashed card with "…".
  Watching and away people aren't seated; People lists them. The moderator's seat says "Hosting"
  and has the round host marker. Beyond 10 seats, the last one reads "+N" and the People tab
  lists everyone.
- **The middle**: the mat shows a progress ring ("3/5"), "3 of 5 voted", who the round is waiting
  for, whether the cards flip by themselves, and **Reveal cards** (moderator).
- **The control panel** under the table, the table's width: for the moderator, who doesn't vote
  by default (an owner rule), "You're facilitating. Players vote; you run the round." with a
  "Vote too" link that opens Room settings, and the round tools: Clear votes, Reset timer, Skip
  story, Stop voting. Stop voting is a normal button now: stopping isn't an error.
- **Join notices** ("Jonah joined via link") show as a dark toast at the bottom left of the stage,
  where they cover no seat.
- **The rail** (approved by the owner): a Stories / People switch. Stories has the filters (To do,
  Done, All), CSV download, rows and **Add story**. Each row has "Vote" (moderator, not the current
  story) and one "⋮".
- **The "⋮" menu**: Edit story, the statuses as radio items (current one ticked), Delete story.

### A player's view and the card picker

![A player during a round](mockups/room-player.png)

The owner tried a fanned hand (round 2), a Dock-like tray (round 3) and a picker grouped by
size (round 4), and found today's layout easier: every card visible, large, with real playing-card
corners, and nothing to scroll. So the picker **keeps today's cards** and only polishes them:

- The control panel right under the table, the same width: "Pick your card" and what it means on
  the left ("You can change it until the cards flip."), "Your vote 5" and the keyboard hint on
  the right.
- All the deck's cards on one row on desktop, each with its value in the corners (the bottom one
  turned, as today) and large in the middle. No grouping, no scrolling.
- Hover lifts a card a little. The picked card rises, fills with the accent and gets a white
  check badge. At the same time your seat's card turns face down and shows your value to you
  only.
- On a phone the cards wrap into a 5-column grid, and the picker sits **between the table and
  Stories / People**, so voting needs no scrolling.
- The picker is one `toolbar` Tab stop with arrow keys; each card keeps its name ("Vote 5") and
  `aria-pressed`.

### After the flip

![After the flip](mockups/room-revealed.png)

Every seat's card turns over: the median value with an accent border, the lowest and highest
with an amber border and a "Lowest" or "Highest" label under the name, so colour is never the only
signal. On the mat the cards sort into **piles by value**, each with its voters' avatars; the
piles carry "Low", "Median" and "High" tags ("Everyone" when all agree) and a vote count ("3
votes"); the seat cards already say who voted what. The stats flank the piles: Average and Median
on the left, Range and Agreement on the right. Everything else stays **inside the mat**, so the
result and the decision read as one block:

1. **The verdict**, under the piles, in plain words. Spread: "Spread over 3 cards:
   hear from Leo (3) and Jonah (8) first" (amber). One step apart: "Close: 5 and 8 are one step
   apart" (amber). Everyone the same: "Everyone agrees on 5" (green).
2. **The settle row** (moderator), under a hairline, inside the mat (the owner's choice):

   | Left                                       | Centre                 | Right          |
   | ------------------------------------------ | ---------------------- | -------------- |
   | "Other value" field (placeholder "e.g. 6") | **Accept 5** (primary) | **Vote again** |

3. **Quick pick** chips right under the field (a group labelled "Quick pick" for screen readers): the median ("5 median"), every other voted value,
   and the next deck card up. A chip puts its value in the field.

Players see "Ravi is settling the estimate. Your card counts until then." in place of the settle
row.

The control panel under the table keeps the round tools for the moderator, and the cards for a
player. The button always names what it will save:

![Typing another value](mockups/results-typed.png)

- Empty field → "Accept 5" (the median). Typing "3" or tapping the 3 chip → "Accept 3".
  Clearing the field brings back "Accept 5".
- The field keeps today's rules (up to 8 characters, such as 6 or XL) and its error state, and
  Enter in the field accepts.
- `custom-estimate` is folded into the results panel: one form, one submit. "Set estimate" goes.

Everyone agrees:

![Everyone agrees](mockups/results-unanimous.png)

A full room (ten seats, a long name, "+3 more"): the table and the inner table keep their size.

![A full room](mockups/room-crowded.png)

In the dark theme:

![The table in the dark theme](mockups/results-dark.png)

### Changing a vote after the flip

![A player after the flip](mockups/room-player-revealed.png)

With **Allow changing votes after the flip** on (Room settings, off by default), the card panel
stays open after the flip: "Changed your mind? Pick another card until Ravi settles the
estimate." The seat's card, the piles, the verdict and the stats update live, and the moderator
sees a short notice ("Leo changed 3 → 5"). Once the estimate is settled (Accept, Vote again or
Skip), a new round starts and the old round's cards are locked for good. With the setting off,
the panel reads "Cards are locked until the next round" after the flip, as today.

### An empty room

![An empty room](mockups/room-empty.png)

When the moderator is alone, the empty seats are dashed **Invite** chairs, and the middle of the
table says "Your table is ready" with the link and **Copy link**. Clicking a chair opens the
invite dialog. The control panel says "You're facilitating" and that the round tools appear when
the first player joins. This replaces today's "No players yet" message.

### Loading

![Room loading](mockups/room-loading.png)

`RoomStatus.Loading` renders `room-skeleton`, which has the shape of the room: the seats with
their cards, the mat, and the control panel with its cards. When the browser
already knows the room (My rooms, or the room just created), the skeleton reads "Opening Sprint 42…".
Otherwise it reads "Opening the room…". The join page gets `join-skeleton` the same way.

### Creating a room

![Creating a room](mockups/landing-creating.png)

The create form locks (`inert`) and shows three steps: **Signed you in as a guest → Setting up
Sprint 42 → Opening the room**. The step list is the form's live region. The hero's right side is
the room's own table after a flip (cards at the seats, piles, the verdict), with toasts arriving,
so the product shows itself.

### Room settings

![Room settings](mockups/settings.png)

A side sheet (a full-screen dialog under 768 px) built on the native `<dialog>` like the other
dialogs. Groups: Card deck (four tiles with their values), Voting (I vote too, Flip when everyone
has voted, Start the next story by itself, **Allow changing votes after the flip**), Timer (time
per round, Lock voting at time up).

### My rooms

![My rooms](mockups/my-rooms.png)

Cards in a grid: name, "Opened 2 days ago", code, role, **Open** (primary for the most recent).
Forget and Back up as CSV move into "⋮". The browser-data note becomes one quiet line with
"Back up all as CSV". There's a "Start a new room" tile at the end.

### Phone

| Player voting                               | After the flip                                        | Loading                                       |
| ------------------------------------------- | ----------------------------------------------------- | --------------------------------------------- |
| ![Phone, voting](mockups/mobile-voting.png) | ![Phone, after the flip](mockups/mobile-revealed.png) | ![Phone, loading](mockups/mobile-loading.png) |

Header: logo mark, room name, timer, Invite (icon), "⋯". The table keeps its two rows of three
seats, each with its smaller card, and the mat in the middle; more people scroll sideways inside a
row. The card panel comes next, every card visible in a 5-column grid, then the Stories / People
switch; the cards sit in a 7-column grid of two rows, so voting needs no scrolling. After the flip,
the settle controls stay inside the mat: the field and Accept on one row, then three quick picks
and Vote again on the next. The moderator's round tools sit in the panel under the
table.

### Landing and legal pages (in scope by the owner's decision)

- **Hero**: the headline, the lede, and the create form (shown at once, no fade-in). On the right,
  `hero-stage` keeps its loop (the seats' cards turn face down one by one, flip, the piles form,
  toasts arrive) but is rebuilt as the room's new table, so the demo and the product look the same.
- **How it works**: three real steps, so numbered (Pick a name, Share the link, Vote and flip),
  each with a small card illustration instead of the big digits.
- **Features**: one wide "smart voting" panel showing an actual result (the table and its bars) and three
  plain feature rows instead of five identical cards.
- **Guest or account, FAQ, closing call to action**: same content, quieter cards, sentence-case
  headings, no eyebrow labels.
- **Legal pages**: a readable 68-character column, a sticky table of contents on desktop, and
  "Last updated" at the top.

## Component tree

```mermaid
flowchart TB
  room["RoomPage"] --> rsk["room-skeleton (Loading)"]
  room --> rh["room-header: name, code chip, presence, timer, settings, Invite, ⋯"]
  rh --> menu1["app-menu: Add story, My rooms, Tour, Theme"]
  room --> rb["round-bar: key, title, story n of m"]
  room --> tbl["room-table: two seat rows + middle"]
  tbl --> seat["table-seat: ring, name, state"] & mid["table-middle: progress ring, count, Reveal"]
  seat --> sc["seat-card: thinking, back, value, host marker"]
  tbl --> chair["invite-chair (empty room)"]
  mid --> res["results-panel: value piles with tags, stats, verdict"]
  res --> settle["settle-estimate: Other value, Accept N, Vote again, quick picks"] & cb["confetti-burst"]
  room --> dock["control-panel: under the table, the table's width"]
  dock --> hand["card-picker: the whole deck as a toolbar"] & tools["round-tools: facilitating, Vote too, 4 tools"]
  room --> rail["room-rail: Stories | People"]
  rail --> st["stories-list: filters, CSV, rows, Add story"] & pp["people-list"]
  st --> row["story-row: Vote + app-menu (Edit, statuses, Delete)"]
  room --> sheet["room-settings-sheet (moderator)"]
  room --> id["invite-dialog"] & asd["add/edit/delete story dialogs"] & tour["room-tour"]
  landing["LandingPage"] --> hf["hero-form + create-steps"]
  join["JoinPage"] --> jsk["join-skeleton (Loading)"]
  mine["MyRoomsPage"] --> rc["room-card + app-menu (CSV, Forget)"]
```

New shared building blocks (`shared/components`):

| Component / directive | Does                                                                                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app-menu`            | Menu button + popup: `aria-haspopup="menu"`, roving focus, ↑/↓/Home/End/type-ahead, Escape returns focus, click outside closes, flips up near the bottom. Items: `menuitem`, `menuitemradio`, separators, a danger tone |
| `app-skeleton`        | A shimmer block (`line`, `circle`, `card`, `table` shapes), `aria-hidden`; the shimmer stops under reduced motion                                                                                                       |
| `app-sheet`           | Side sheet on the native `<dialog>` (`appModal`), full screen on a phone                                                                                                                                                |
| `app-segmented`       | The Stories / People switch and the filters: a `tablist` with arrow-key movement                                                                                                                                        |

Old → new in the room:

| Today                                                   | Becomes                                                      |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| `story-header` (separate card, red Stop voting)         | `round-bar` + Stop voting in `round-tools`                   |
| `poker-table` (one seat, deck inside)                   | `room-table` (seats with cards + middle) and `control-panel` |
| `results-panel` + `custom-estimate`                     | `results-panel` + `settle-estimate` (one form)               |
| `moderator-controls` (4 actions + 6 settings)           | `round-tools` (in the control panel) + `room-settings-sheet` |
| `players-panel`                                         | `people-list` in the rail                                    |
| `stories-table` + `story-actions` + `story-status-menu` | `stories-list` + `story-row` with `app-menu`                 |
| "Opening the room…" text                                | `room-skeleton`                                              |

## Class diagram

```mermaid
classDiagram
  class RoomViewModel {
    +view() IRoomState
    +railTab() RailTab
    +settingsOpen() boolean
    +seatsAround() ISeatView[]
    +overflowSeats() number
    +openingName() string|null
  }
  class IRoomState {
    railTab: RailTab
    settingsOpen: boolean
  }
  class SeatLayout {
    <<pure>>
    +rows(seats, max) ISeatRows
  }
  class MenuComponent {
    +items input
    +label input
    +itemPick output
    -activeIndex signal
    +onKeydown(event)
  }
  class LandingViewModel {
    +view() ILandingState
  }
  class ILandingState {
    createStep: CreateStep|null
  }
  class CreateStep {
    <<enum>>
    SigningIn
    Creating
    Opening
  }
  RoomViewModel --> IRoomState
  RoomViewModel ..> SeatLayout
  RoomViewModel ..> MyRoomsService : saved name for the skeleton
  LandingViewModel --> ILandingState
  ILandingState --> CreateStep
```

- `RailTab` (Stories, People) and `settingsOpen` are view state in `IRoomState`, like `storyTab`
  and `inviteOpen` today. `statusMenuStoryId` goes: `app-menu` owns its own open state.
- `SeatLayout.rows` is a pure function: it splits the seats into a top and a bottom row (you sit in
  the bottom row), at most 5 each, and returns how many are left over for the "+N" seat.
- `Verdict.of(votes, deck)` is a pure function: everyone agrees, one deck step apart, or spread
  (with the two values furthest from the median and who voted them). `VotePiles.of(votes)`
  groups the votes by value for the piles.
- `settle-estimate` holds the typed value in a typed form control. Its label is a `computed`:
  "Accept " + (the trimmed value, or the suggestion). Quick picks set the control's value.
- `openingName` reads the saved room from `MyRoomsService` by id, so the skeleton can name it
  before any snapshot arrives.
- `ILandingState.creating: boolean` becomes `createStep: CreateStep | null`. The create stream
  sets each step as it passes it (`tap` after sign-in, after the commit, on navigation).

## Sequence diagram

```mermaid
sequenceDiagram
  actor O as Organiser
  participant H as hero-form
  participant VM as LandingViewModel
  participant A as IAuthService
  participant R as RoomsService
  participant RP as RoomPage
  O->>H: Create room
  H->>VM: create()
  VM-->>H: createStep = SigningIn (form inert, steps shown)
  VM->>A: signInAsGuest(name)
  A-->>VM: user
  VM-->>H: createStep = Creating
  VM->>R: create(room)
  R-->>VM: roomId
  VM-->>H: createStep = Opening
  VM->>RP: navigate /r/{id}
  RP-->>O: room-skeleton "Opening Sprint 42…"
  RP-->>O: the room (first snapshots)
```

The story menu, by keyboard: Tab to "⋮" → Enter or ↓ opens and focuses the first item → ↑/↓
move → Enter picks (a status change goes through `storyCommands.setStatus` as today) → the menu
closes and the focus goes back to "⋮". Escape closes without picking.

## Responsive layout

| Width       | Layout                                                                                  |
| ----------- | --------------------------------------------------------------------------------------- |
| ≥ 1200 px   | Stage (table, control panel) + 380 px rail                                              |
| 768–1199 px | Stage full width; the rail's switch and lists go under the control panel                |
| < 768 px    | Compact header; small table with small seat cards; 5-column card panel; switch under it |

## Accessibility

- The seats are a list ("Table, 6 people"), and each seat's accessible name says its state ("Leo,
  voted"). The table's count is a `role="status"`, so arrivals and votes are announced once, as today.
- Cards keep their names and `aria-pressed` ("Vote 5"). The card panel is a `toolbar` with arrow-key
  movement, so it's one Tab stop.
- `app-menu` follows the WAI-ARIA menu button pattern. The statuses are `menuitemradio` with
  `aria-checked`.
- Skeleton: the region has `aria-busy="true"`; the blocks are `aria-hidden`; one `role="status"`
  says "Opening the room…". The `h1` exists during loading, as today.
- Colour: every new pair is checked for 4.5:1 text and 3:1 non-text, on both themes and on the table.

## Data model and rules

One addition, for "Allow changing votes after the flip" (owner's request, 2026-12-16):

- `rooms/{roomId}.changeAfterFlip: boolean`, **false** by default. Rooms without it read as false.
  The moderator changes it like the other settings (`changedOnly` adds the key; it must be a
  boolean).
- `rounds/{round}/votes/{uid}`: today a vote can be written only while the round is open
  (`revealed == false`, no `rounds/{round}` yet). The rule gains a second case: an **update** of
  your own existing vote when the room has `changeAfterFlip == true`, the round is the room's
  current round, it's revealed, and the story is still the active one. Creating a vote after the
  flip stays denied, so only players who voted before the flip can change.
- Settling (Accept, Vote again, Skip, Stop) already starts a new round (`round + 1`,
  `revealed: false`), so the old round's votes no longer match `room.round` and are locked
  whatever the setting. No new field is needed for "settled".
- The 1-per-second write limit on votes applies unchanged.
- `docs/architecture/data-model.md` and its diagram are updated.

Everything else is view-layer only: components, view-model view state, styles, e2e Page
Objects and the tour steps.

## Tests and e2e impact

- New specs for every new component, directive and pure function; the coverage floor stays 90 %.
- The Page Objects change where controls move. "Change status: X" now opens the menu, Edit and
  Delete are menu items, "Card deck" moves into Room settings, and "My rooms" moves into "⋯". The
  journeys and assertions stay the same.
- The tour's steps (`tour-steps.constants.ts`) point at the new targets: table, card panel, rail,
  settings.
- axe on every page in both themes, plus the open menu and the open sheet.
- Rules tests for the new case: allowed (setting on, revealed, current round, own existing vote,
  a card of the deck); denied (setting off; another player's vote; a new vote after the flip;
  an older round; after settling; not a card of the deck; faster than 1 per second).
- `e2e:firebase`: two browsers, the setting on: a player changes their card after the flip and the
  moderator's piles update; then the moderator accepts and the change is refused.

## ADRs raised

- **ADR-0019 — The room as a table**: the two-row table layout, the card picker, the settings
  sheet, `corner-shape: squircle` with a fallback, and the shared menu pattern, which replaces the
  inline status strip.
- **ADR-0020 — Changing a vote after the flip**: why it's opt-in (anchoring), how the rule
  bounds it (own existing vote, current revealed round), and why settling needs no new field.

## Review

- **Round 1 (2026-12-16)**: the owner approved every screen except the table and the results. The
  table was too dark and too round. They asked for Apple-icon corners, checked contrast, a results
  row with an "Other value" field, Accept in the centre and Vote again on the right, quick-pick
  chips that fill the field, and an "Accept N" button that follows the field. They also asked to
  take inspiration from the home page's demo table. The table, hand and results above are the
  revised design.
- **Round 2**: the owner asked for more: research other sites, be more creative, keep the current
  colours, don't copy. The round-2 mockups and this document are kept in
  [`archive/round-2/`](archive/round-2/) at their request.
- **Round 3**: the research above; votes land in a pile in the middle and sort
  into value piles at the flip; a verdict says who to hear from; invite chairs for an empty room;
  a stepper for the round. During the round, the owner found the fanned hand unimpressive (its
  cards covered each other's numbers), so it became the card tray. Kept in
  [`archive/round-3/`](archive/round-3/).
- **Round 4**: the owner still didn't like the card area, found the lavender
  middle unattractive and asked for white/dark shades, and asked for an opt-in setting to let
  players change their card after the flip but not after settling. The table became white with a
  recessed grey mat; a picker grouped by size was tried, then the owner preferred today's layout
  (all cards visible, no scrolling), so the picker keeps today's cards with polish, and sits above
  Stories / People on a phone. Kept in [`archive/round-4/`](archive/round-4/).
- **Round 5**: the owner asked for a complete redesign of the table and the card selection. A
  "board" (a lineup of players' cards, a status band and a deck rail that became the result) was
  tried; the owner found it worse than the round-4 table. Kept in
  [`archive/round-5/`](archive/round-5/) for reference only.
- **Round 6** (this version): back to the round-4 table, improved, with a target of 9.7/10 set by
  the owner. Each seat has its own card (thinking, face down, value), with "Lowest" and "Highest"
  labels after the flip; the moderator has a host marker. The mat shows the round (a progress ring
  and Reveal, then piles with Low / Median / High tags and the stats). A control panel of the
  table's width sits under it: the cards for a player, the round tools for the moderator. During
  the round the owner asked to keep the settle row in the middle of the table, as in round 4.
  The owner then asked for the settle row inside the mat, under the stats, so the verdict, stats,
  field, Accept, Vote again and quick picks all live in the inner table. Kept in [`archive/round-6/`](archive/round-6/).
  **Approved by the owner**, who then asked to push it towards 9.7/10.
- **Round 7** (this version): polish towards 9.7. The inner table has one fixed size in every
  state (640 × 283 px, 24 px padding on every side; the owner asked that it never change) and the
  seat rows a fixed height, so the table never moves at the flip. Stats moved beside the piles,
  piles show a vote count, the moderator's voting view is one centred column (pile, count,
  Reveal), a crowded-room frame proves ten seats, long names and "+3 more", and the phone's cards
  became a 7-column grid. The owner then flagged margins: the seats now clear the table's rim, the
  story bar sits on one line on the table's edges, the panel's cards align with its heading, and
  join notices align with the table. Kept in [`archive/round-7/`](archive/round-7/).
