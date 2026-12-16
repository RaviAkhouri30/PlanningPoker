# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.17.0] — 2026-12-17

### Added

- **Watch the demo on the landing page.** A new "Watch" section has the full tour (16:9) and the
  60-second Short (in a phone frame), and plays them in the page. Until you press play it shows
  only our own poster, so nothing is sent to YouTube; then the privacy-enhanced
  `youtube-nocookie.com` player loads, already playing (ADR-0023). "Watch" is in the header.
- **Seats show as away as soon as a tab closes** or leaves the room (a best-effort `leftAt` mark),
  instead of after 150 s. The join page counts only people who are online, and says "Live now"
  only when someone is.

### Fixed

- A code no room could have (such as `ZZZZ-0000`) says "No room has that code" instead of the
  usage limit. A real refusal names the likely causes.
- A failed "Create room" is shown and announced once, by the form that was used.
- The estimate field flags a minus sign as soon as it's typed.
- Screen readers hear "Mira, Ready" without a stray space.
- The To do list says "All stories estimated." once every story is settled.
- The served HTML has a canonical link.

## [1.16.2] — 2026-12-17

### Fixed

- **A failed "Create room" says why, and stays said.** The reason now sits by the button until the
  next try, instead of in a toast that faded after 2.4 s, and the button says "Try again". A
  refused request names the likely causes: a VPN, an ad blocker or strict privacy settings blocking
  the security check, or the daily usage limit. It no longer claims only the usage limit.
- **No negative estimates.** "Other value" refuses a leading minus (`-` or `−`), and
  `firestore.rules` refuses it too. A long typed estimate (up to 8 characters) fits the "Settled at"
  card instead of overflowing it.
- **Unknown addresses answer 404** with a "Page not found" page, instead of the home page with
  status 200 (ADR-0022).
- **The room code shows on phones**, under the room's name. The theme switch moves into the ⋯ menu
  there, to make room.
- Adding a story while the list shows Done switches it to To do, so the new story is in view.
- "How it works" says "8-character code", as the codes are.
- The Add-story dialog's Close button is no longer red, which is kept for deleting.
- Screen readers hear "Alex (you), Hosting, Watching" instead of a stray colon and no role.
- The create button keeps "Create room as Alexandra" on one line.
- Checkboxes are 24 px (WCAG 2.2 target size), and the comparison table fits a phone screen.

### Added

- **Link previews**: Open Graph and Twitter card tags with a 1200×630 image, so room links pasted
  into Slack or Teams show a card. Also a per-page canonical link, `noindex` on rooms and other
  private pages, `robots.txt` and `sitemap.xml`.
- Sign-in starts getting ready (the SDK and the App Check token) as soon as the terms box is
  ticked, so "Create room" waits less.

## [1.16.1] — 2026-12-17

### Security

- **No known vulnerable dependencies** (ADR-0021). GitHub reported 44 on `main` (4 critical, 28
  high); `npm audit` now finds none in the app, `api/` or `functions/`. Angular moves to 22.3
  (with the patched Vite), the lint tools and `firebase-tools` to their patched releases, and the
  rest of the lockfiles update in range. Overrides scoped to `firebase-tools` force the patched
  `tar`, `glob`, `uuid`, `rimraf` and `@opentelemetry/core` that its latest release still lacks.

### Changed

- The port adapters `extends` their abstract ports instead of `implements` them, as the new
  `typescript-eslint` rule asks; behaviour is unchanged.

## [1.16.0] — 2026-12-16

### Added

- **Changing a vote after the flip** (ADR-0020), a new Room settings switch, on by default. Players
  who voted can pick another card after the flip ("Changed your mind?") until the estimate is
  settled. The seat cards, piles and figures update live, and the moderator gets a
  toast such as "Leo changed 3 → 5". `firestore.rules` enforces it: no first vote and no taking a
  card back after the flip, and every card locks once the estimate is settled.
- **Loading you can see.** Creating a room shows its steps (signed in, set up, opened) and locks
  the form. Opening a room draws the room's shape at once, with its saved name. The join page
  shows its room preview and form while they load.
- **A little magic.** Pearl cards zoom and tilt on hover, squash when pressed and wobble when
  picked, in a burst of sparkles in random colours. The flip pops the vote piles in with sparkles,
  and accepting an estimate shows everyone "Settled at 5", stamped on the table.
- **Settings remembered in your browser**: the next room you create starts with your last deck,
  switches and timer, and with "I vote too" as you last left it.
- **Contents on the legal pages**, sticky beside the text on wide screens, with "Last updated"
  under the title.

### Changed

- **The room is a table** (ADR-0019). Seats with each player's card sit around a white table whose
  size never changes. The round, the results and your cards share the table's mat, with arrows and
  dots between them: a round opens on your cards, moves to the round once your card lands, and
  opens the results at the flip. The moderator's tools (Reset timer, Clear votes, Skip story, Stop
  voting) are purple pills under the round's steps, each icon on its own colour badge.
- **One menu per story.** "⋮" opens a menu with Edit, the statuses and Delete, instead of a strip
  that pushed the table down.
- **A calmer room header.** Presence, the timer, the theme button, a gear for Room settings, Invite
  and "⋯" for the rest, on one row on a phone.
- **Room settings in a sheet**: the deck, the countdown and its lock, auto-reveal, auto-start, the
  join role and "I vote too". Clicking outside closes it. A first room's moderator still doesn't
  vote by default.
- **Stories and people in one rail**, beside the table on wide screens and below it on smaller ones.
- **Hold to delete.** On My rooms, deleting a room for everyone (or leaving one) needs the button
  held until it fills; a quick click only says "Hold until it fills". Screen readers can still
  activate it directly.
- **My rooms as cards**, with Open as the main action and Back up or Forget in a "⋮" menu, plus a
  "Start a new room" tile.
- **The landing page** shows a looping demo table (the cards wait, turn over and settle), "How it
  works" told with hands of cards, and one smart-voting panel before the other features. The form
  shows at once, with no fade-in.

### Fixed

- Under reduced motion, the landing demo no longer stacks its texts on top of each other.
- On a phone, the landing and My rooms headers fit on one row.

## [1.15.0] — 2026-12-16

### Added

- **A terms dialog for returning guests** (ADR-0018). When the terms change, or when a guest's rooms
  date from before PlanningPoker asked for them, opening a room shows a dialog to accept the
  current version. It can't be dismissed: accept, or leave for My rooms, where rooms can still be
  backed up, left or deleted. The join page says "We've updated our terms" in the same case.
- An alone facilitator sees "No players yet" and an "Invite your team" button instead of "0 / 0".

### Changed

- **The terms box shows on every new room**, never ticked in advance, even after an earlier
  acceptance. Joining a room still asks once per version of the terms.
- A missed terms box turns red, with an icon and a message. An error toast appears and the focus
  moves to the box.
- Form errors are red with an icon, instead of the accent colour, and an invalid field gets a red
  border.
- "Or settle on another value": the field and "Set estimate" are now one control, with a hint, and
  fit the table on a phone.
- On a phone, the room header's "Add story" and "My rooms" are icon buttons, so the actions fit
  on one row.
- The privacy policy says the app asks again before you open a room, too, and that you can still
  manage your rooms if you decline.

### Fixed

- Results say "1 vote", not "1 votes".
- On a phone, the results panel no longer grows wider than the table.

## [1.14.2] — 2026-12-16

### Security

Fixes from a second security audit, of 1.14.1 (ADR-0017): one medium and two low findings fixed.
A medium finding about the shared usage pause is accepted and documented.

- When someone leaves a room, the clean-up now reads only the votes they cast, not every round of
  the room, so repeatedly joining and leaving can no longer run up the bill.
- **Rooms made before 1.14.1 (6-character codes) are retired.** Their links show "room not found",
  and My rooms marks them as retired. Export a CSV backup of any such room before upgrading.
- Each seat can change at most once a second (a vote, a profile edit or a role change). Fast card
  changes are still sent, one after another.

## [1.14.1] — 2026-12-15

### Security

Fixes from a security audit of 1.14.0 (ADR-0016). None was critical, high or medium.

- A room that was just deleted can no longer be created again by a former member before its votes
  are erased, which could have revealed votes from rounds that were never flipped.
- Firestore use now has a monthly cap as well as the daily one: past it, the app stays paused until
  the next month, so repeated daily overshoots can't pass the budget.
- Room backups (CSV) defuse formulas that start after spaces or with full-width signs.
- New room codes have 8 characters (`X7K2-92QP`) and new room links a 12-character random part, so
  rooms can't be found by guessing. Existing codes and links keep working.
- A room counter can no longer be left behind after its room is erased.

## [1.14.0] — 2026-12-15

### Added

- **A daily pause to cap the bill** (ADR-0015). Every 5 minutes a function checks the day's
  Firestore use. When it reaches the limit, the database refuses all requests until midnight Pacific
  time, and the owner gets an email. Nothing is deleted, and the owner can lift the pause early.
- **Usage limits**: a guest can create one room every 30 seconds and 20 a day, a room seats 50 people
  and holds 200 stories, and a seat's presence updates at most every 20 seconds. The rules enforce
  them; the app explains each one.
- "PlanningPoker is paused for today" in a room or on the join page during a pause, with a note that
  rooms are safe.

### Changed

- Joining, leaving, and adding or deleting a story also update a counter in the same write.
- Rejoining a room no longer marks you present on its own: the room's heartbeat does.
- The landing page says guests can create up to 20 rooms a day, instead of unlimited rooms.
- The privacy policy lists the count of rooms each guest created, deleted 2 days after their last
  new room.

### Upgrade notes

- Deploy the functions before merging (`npm run deploy:functions`). Tabs left open from 1.13.0 are
  refused on join, leave and story changes until they reload.

## [1.13.0] — 2026-12-14

### Added

- **Privacy policy** at `/privacy`, linked from every page: what is stored, why, who handles it, how
  long it is kept and how to have it deleted.
- **Accept the terms first.** Creating a room, joining by code and opening a room link ask to accept
  the terms and privacy policy. Nobody is signed in as a guest, and no Google service loads, before
  that. Asked once per browser, and again when the terms change.
- **A warning when adding or editing stories** to keep them free of confidential information.
- Rooms and guest accounts nobody has used for 12 months are deleted every day (ADR-0014).

### Changed

- **Forget now deletes.** A room's moderator permanently deletes it for everyone, with its stories,
  people and votes. Anyone else leaves the room, and their seat and votes are deleted.
- "Your name" is now "Display name", and says a nickname is fine. Browsers no longer offer your real
  name for it.
- My rooms no longer suggests that rooms are stored only in the browser.

### Security

- Fonts are served from our own site instead of Google's, so opening the site no longer sends a
  visitor's IP address to Google.

## [1.12.1] — 2026-12-02

### Changed

- CI deploys `firestore.rules` and the indexes on every merge to `main`, after the rules tests and
  **before** the site, so the site never runs ahead of its rules (ADR-0013). A new **Deploy
  Firestore rules** workflow deploys them on demand, from the Actions tab or the GitHub mobile app.
  Both need the `FIREBASE_SERVICE_ACCOUNT` secret; until it is added, the site workflow skips the
  rules with a warning.

## [1.12.0] — 2026-12-01

### Added

- **Start voting / Stop voting**: one large button in the story header. Adding stories never starts
  a vote, so the moderator can add the whole session first. Stop voting cancels the round: the
  cards played are dropped unseen and the story goes back to "To estimate".
- **Auto-start next story** switch in the moderator controls, off by default: when on, accepting
  or skipping a story opens a round on the next one to estimate. The first story always waits for
  Start voting.
- **Edit**, **Delete** (asks first) and a **⋮ status menu** on every story. Statuses set by hand:
  To estimate, Needs info, Blocked, Deferred, Split, Skipped and Dropped.
- The moderator's room settings (deck, auto-reveal, auto-start, join role, countdown and its lock)
  are remembered in this browser and used for their next room.

### Changed

- Accepting or skipping a story no longer starts the next one unless auto-start is on.
- **Lock voting at time up** is off for new rooms.
- The header's **My rooms** button is teal, so it stands apart from Invite (AA contrast in both
  themes).
- The room tour mentions Start voting, the lock and the ⋮ menu, and shows once more.

### Security

- `firestore.rules`: votes are refused while no story is on the table; the new statuses and
  `autoStartNext` are validated. **Deploy the rules before the site** (see AIDLC 0012 operations).

## [1.11.0] — 2026-12-01

### Added

- A **My rooms** link in the room's header, next to Invite. It opens the list of every room this
  browser has created or joined, so switching to another room (or starting a new one) no longer
  means editing the address.

## [1.10.3] — 2026-11-26

### Fixed

- The round countdown no longer hits 00:00 the moment it starts on a device whose clock runs fast.
  It compared the server's start time with the device's clock, so a laptop a minute or more ahead
  ended a one-minute round at once (and locked voting in that tab). The room now reads the server's
  time once from `/api/health` and counts down on that; without the API (`npm start`, the
  emulators) it falls back to the device's clock. New `IServerClock` port with browser and fake
  adapters.

## [1.10.2] — 2026-11-26

### Fixed

- The room tour's step card now uses the opposite theme to the page (light on a dark site, dark on
  a light one), so it no longer blends into the dimmed room behind it.
- **Forget** on My rooms now asks first. Guests have no account, so the warning says it can't be
  undone and shows the room's code to note down, since that or the link is the only way back in.

### Security

- App Check enforcement is on for Cloud Firestore (owner, in the console): a request without a
  valid App Check token is refused (ADR-0012, AIDLC 0011).

## [1.10.1] — 2026-11-26

### Changed

- App Check now uses the **reCAPTCHA Enterprise** provider (Firebase "Fraud Defense") instead of
  the classic reCAPTCHA v3 provider, which Firebase has deprecated (ADR-0012). The deploy workflow
  passes the `FIREBASE_APP_CHECK_SITE_KEY` secret through to the runtime config, so a key set in CI
  reaches the live site. Still a no-op until the owner sets the key and turns on enforcement.

## [1.10.0] — 2026-11-26

### Security

- App Check (reCAPTCHA v3) support: when a site key is set in `runtime-config.js`, every Firestore
  and Auth request carries an attestation token, so only the real app can spend the project's quota
  — the defence against scripted abuse where there's no server to rate-limit (ADR-0012). Ships dark;
  the owner creates the key and turns on enforcement from the console.

## [1.9.0] — 2026-11-26

### Changed

- Presence heartbeat every 60 s instead of 30 s, and paused while the tab is hidden: a room costs
  far fewer Firestore reads (about 55–60 %), and a room left open in a background tab costs
  nothing. "Online" now means seen within 150 s.

### Fixed

- Mobile layout shift: a size-matched fallback font stops the page moving when the web fonts load,
  and the footer no longer appears before the page and gets pushed down (Lighthouse CLS 0).

### Security

- The site now sends security response headers (anti-clickjacking `X-Frame-Options`/`frame-ancestors`,
  `X-Content-Type-Options`, `Referrer-Policy`, HSTS, `Permissions-Policy`), from a full audit of the
  rules, auth, CSP, dependencies and the API (docs/aidlc/0010-performance-and-security).
- Hashed build files are cached for a year as `immutable`, so returning visitors don't re-fetch them.

## [1.8.0] — 2026-11-25

### Added

- The room tour explains the countdown and, for the moderator, how to settle an estimate
  (including typing the agreed value). It shows once more to moderators who saw the old tour.
- Tour keyboard support: the arrow keys move between steps, each step is announced, and closing
  the tour returns focus to the button that opened it (or to the tour button). Progress dots.

### Fixed

- Accessibility: the vote cards' names now include the value shown on them (voice control),
  the room has a main heading before its first story, the landing footer sits in a landmark,
  pages have a heading while loading, and the join form's tab panel uses an allowed role.
- The countdown shows its full length while no round is running, instead of ticking down.

### Changed

- The e2e accessibility scans also check WCAG 2.1 A and axe's best practices, and scan the join
  page.

## [1.7.0] — 2026-11-25

### Added

- **Settle on another value**: after the flip the moderator can type the estimate the team agreed
  on in discussion (another card, or a value outside the deck such as "6", up to 8 characters)
  and set it with "Set estimate" or Enter, instead of accepting the suggested card.

## [1.6.0] — 2026-11-25

### Added

- **Round countdown**: the timer counts down from one minute, turns amber with a warning toast
  at 20 seconds and red with a "time's up" toast at zero.
- **Lock voting at time up** (on by default): at zero the cards are disabled until the moderator
  presses "Reset timer". The Firestore rules refuse late votes too.
- The moderator sets the countdown from 00:30 to 10:00 in 30-second steps, and can turn the lock
  off so votes still count until the cards flip.

### Changed

- The header timer shows the time left instead of the time spent.

## [1.5.0] — 2026-11-25

### Added

- **Stories table** under the voting area: key, story and notes, status, estimate and rounds,
  with Active, Completed and All tabs, Download CSV, and an "Add story" button for the
  moderator. The moderator picks the next story from its row ("Vote", or "Re-estimate" for a
  settled one). On phones each story becomes a card.
- The Add story dialog lists every story added with "Add another", each with an animated tick,
  and has a red Close button. Closing with "Add story" confirms with a toast.

### Removed

- The narrow Stories side panel (replaced by the table).

## [1.4.1] — 2026-11-25

### Changed

- A smaller landing page hero: the title is 36 px on desktop (26 px on phones) on two balanced
  lines, and the introduction is 16 px, so the create form fits above the fold.

## [1.4.0] — 2026-11-25

### Added

- **Light and dark themes**: a switch in every page header (system, light, dark), remembered per
  browser, with no flash of the wrong theme on load.
- **Animal avatars**: 16 animals to pick on the create and join forms (a random one by default),
  shown on every seat. The Firestore rules accept only known avatar ids.
- **Facilitate without voting**: the organiser can run the session as a facilitator (ticked by
  default when creating a room) and switch to voting in the room; auto-reveal waits only for the
  players.
- **Add story dialog**: "Add story" in the top bar and on the empty table opens a dialog with the
  story line and optional notes; "Add another" keeps it open.
- **My rooms** (`/rooms`): every room this browser created or joined, with its code, your role
  and the last visit, to open or forget. A guest who comes back to the home page lands there.
- **A saved guest profile**: the create and join forms start with the name and avatar this
  browser last used.
- A notice that guest data (name, avatar, room list, moderator rights) lives in this browser.
- **CSV backup**: download a room from its Stories panel, or one room or all rooms from My rooms.
  UTF-8 with a header row, one row per story with the estimate and each voter's last revealed
  card; formula-like cells are defused. Built in the browser; nothing is uploaded.
- Join toasts in the room when a real person takes a seat ("Priya joined the room").
- `IFileSaver` port (browser download and in-memory adapters).

### Changed

- The room is redesigned: a light stage with the cards in the centre, and results that show the
  average, median, agreement, each person's card and a distribution coloured from low (green) to
  high (red), with grey for no vote.
- The Stories panel no longer has its own add field; adding goes through the dialog.
- A tighter landing page hero with a smaller title.

## [1.3.0] — 2026-11-25

### Added

- A guided tour of the room: a spotlight on each part and a card with Back, Next and Skip. It opens
  by itself once per browser for the room's moderator; anyone can replay it from the new "?" button
  in the top bar. Escape closes it.
- `IPreferenceStore` port (browser `localStorage` and in-memory adapters) to remember that the tour
  was shown.

### Changed

- The copyright footer is split: the notice on the left, "No account needed · Terms of use" on the
  right, lined up with each page's content width; centred on phones.

## [1.2.0] — 2026-11-25

### Added

- Copyright: `LICENSE` (© 2026 Ravi Akhouri, all rights reserved), a copyright footer on every
  page and a Terms of use page (`/terms`) that says no account is needed to use the app.
- "Add story" in the room's top bar and "Add a story" on the empty table, for the moderator: both
  move the cursor to the story field.
- `npm run start:live`: a development server against the real Firebase project, and
  `deploy:rules` now always targets the `live` project alias.

### Changed

- The card deck choice is collapsed by default and names the current deck; the moderator controls
  are more compact.
- The empty table has an icon and a clearer call to action.
- The room's top bar scrolls away on phones instead of staying stuck.

### Fixed

- Story rows in the Stories panel were clipped on the left and stacked vertically, because they
  shared a class name with Bootstrap's grid.

## [1.1.0] — 2026-11-25

### Added

- Landing page: create a room as a guest, join by code, how it works, features, comparison, FAQ.
- Join page behind a room's link: name, colour and player or spectator.
- Live planning room: stories, a table with seats, a private card deck, the flip, results
  (average, median, distribution, agreement, outlier hints), accept, vote again, skip, four decks,
  auto-reveal, round timer, players list and invite dialog with link and code.
- Firestore security rules with tests: votes are unreadable to others until the flip.
- Playwright suites: one browser on the Fake backend and two browsers against the emulators.

### Fixed

- The landing page's sample room code now uses only characters the app issues.
- The comparison table's scroll area is reachable by keyboard on phones.

## [1.0.0] — 2026-11-25

### Added

- Foundation: Angular 22 app, MVVM base classes, ports with Fake and Firebase adapters, design
  tokens, lint, unit, rules and e2e tooling, Azure Static Web Apps workflow, `api/` health function,
  CLAUDE.md and docs.
