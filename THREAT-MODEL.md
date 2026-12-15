# Threat model: PlanningPoker
<!-- threat-model-format: 1 -->

> **Draft for the owner to correct.** Written on 2026-12-15 from the code and `docs/`. Lines marked
> `(assumed)` are guesses about priorities or deployment that the repository doesn't state.

## System
A real-time planning poker web app. An Angular single-page app is served by Azure Static Web Apps
(with one managed Azure Function, `/api/health`). Browsers talk **directly** to Cloud Firestore and
Firebase Auth (anonymous guests); `firestore.rules` is the only server-side control on that data
(ADR-0006, ADR-0008). Firebase functions in `functions/` delete data and run the daily usage pause.
App Check (reCAPTCHA Enterprise) is enforced on Firestore (ADR-0012). The project is on the Blaze
plan with a ₹1000 monthly budget (ADR-0015). `e2e/`, `tests/`, `docs/` and `*.spec.ts` don't ship.

## Principals
- P1 Anonymous visitor: anyone on the internet with the site URL. Controls: every request their
  browser sends, including a modified app or direct SDK/REST calls with a fresh anonymous account and
  a valid App Check token. Trusted for: nothing.
- P2 Guest in a room (player or spectator): P1 with a seat in `rooms/{id}/participants/{uid}`, got
  from the room link or code. Controls: their seat, their votes, their display name. Trusted for:
  reading the room, its people and stories, and other votes only after the flip.
- P3 Room moderator: the guest who created the room (`moderatorUid`). Controls: room settings,
  stories, rounds, flipping, removing people, deleting the room. Trusted for: their own room only.
- P4 Owner / operator: Firebase console, Google Cloud, GitHub secrets, `system/usageWatch.command`.
  Trusted for: everything.
- P5 Firebase functions (admin SDK, bypass rules): triggered by deletes and schedules. Trusted.

## Assets
- A1 Votes before the flip: their secrecy is the product's core promise (ADR-0008).
- A2 Room integrity: stories, estimates, rounds, settings, seats; only the right principal changes them.
- A3 Guest identity: one guest can't act as another, or as a room's moderator.
- A4 The owner's bill: Firestore, functions and reCAPTCHA spend (denial of wallet), and availability
  of every room (the daily pause stops them all).
- A5 Personal data: display names, story text, notes (privacy policy, ADR-0014); deletion must happen.
- A6 Deploy credentials: `FIREBASE_SERVICE_ACCOUNT`, Azure deploy token, Firebase web config.

## Wanted
- W1 Reading another player's vote before the round's `rounds/{round}` marker exists. Where: S1, S2.
  Why: the core promise.
- W2 A guest changing or deleting what only the moderator, or another guest, may change: room
  settings, stories, rounds, someone else's seat or vote; becoming moderator. Where: S1.
- W3 Script injection or HTML injection from text one guest writes and others see (names, room
  names, story titles, notes), including CSV formula injection in backups. Where: S2.
- W4 Bypassing the usage limits or making the bill grow without bound: unbounded documents or
  fields, uncounted writes, rules reads, a way to skip the counters. Where: S1, S4. Why: Blaze. (assumed)
- W5 Data that should be deleted surviving: room erase, leaver's votes, inactive data, quotas. Where: S4.
- W6 Leaking or misusing deploy credentials or the Firebase config in CI. Where: S5.

## Not wanted
- N1 One guest's reads (or a moderator's own room-setting writes) using up the shared daily or
  monthly usage pause, so every room closes. Accepted by the owner on 2026-12-15 (ADR-0017): rules
  can't count reads per user; App Check and the per-guest write limits bound it. Still wanted: any
  path where the owner pays more than the attacker's own reads and writes (amplification, W4).

## Validation
- V1 A rules finding shows the exact request (path, operation, data, batch) and which rule allows
  it; reproduce it with a test in `tests/rules/*.rules.spec.ts` (`npm run test:rules`, emulator only).
- V2 A client finding names the template or code path and the stored input that reaches it.
- V3 Never test against the live project `planningpoker-6bc64`; use the `demo-planning-poker` emulator.

## Surfaces
### S1 Firestore security rules
- paths: `firestore.rules`, `firestore.indexes.json`
- reached by: P1, P2, P3
- input: every document write and read, and multi-document batches, from any signed-in client.
- invariants:
  - I1 Default deny; only the matched paths are reachable. Enforced: `firestore.rules` `match /databases/{database}/documents`.
  - I2 A vote is readable by others only once `rounds/{round}` exists. Enforced: `firestore.rules` `match /votes/{uid}`.
  - I3 Only the moderator changes the room, stories and rounds; the round moves by one; the flip needs its marker. Enforced: `firestore.rules` `isModerator`, `validRoomChange`.
  - I4 A guest writes only their own seat and vote; votes only while the round is open, with a card of the deck. Enforced: `firestore.rules` `isUser`, `roundIsOpen`, `deckCards`.
  - I5 Field sizes and enums mirror `limits.constants.ts`. Enforced: `firestore.rules` `isText`, `validSeat`, `validStory`, `validNewRoom`.
  - I6 Usage limits: 1 room / 30 s and 20 / day per guest, 50 people, 200 stories, presence every 20 s, any other seat change (and so a vote) once a second; counters move by ±1 with the document they count. Enforced: `firestore.rules` `validQuota`, `validCount`, `countedNow`, `presenceAllowed`, `editAllowed`.
  - I7 Rooms and codes can be fetched by id only, never listed; only 8-character codes and ids with a 12-character random part are reachable (legacy rooms retired, ADR-0017). Enforced: `firestore.rules` `currentRoomId`, `match /rooms/{roomId}`, `match /roomCodes/{code}`, `validNewRoom`; `src/app/shared/constants/room.constants.ts`; `functions/src/lib/legacy-rooms.ts`.
  - I18 A deleted room can't be created again until it is erased. Enforced: `firestore.rules` `deletedRoomPath`, `validNewRoom`, `match /deletedRooms/{roomId}`.
- sinks: Firestore documents that other guests read; billed operations.

### S2 Angular client
- paths: `src/app/**`, `src/index.html`, `src/main.ts`, `public/**`, `angular.json`
- reached by: P1, P2, P3 (as data from Firestore and route parameters)
- input: documents written by other guests, route params (`roomId`), room codes, uploaded/remembered local data.
- invariants:
  - I8 No `bypassSecurityTrust*`; templates bind text only. Enforced: `eslint.config.mjs`, Angular sanitisation.
  - I9 Strict CSP in production builds. Enforced: `angular.json` `security.autoCsp`; `public/staticwebapp.config.json` `globalHeaders`.
  - I10 No SDK types leave `core/backends`; votes hidden by rules, not the UI. Enforced: `src/app/core/backends/**`.
- sinks: DOM rendering, CSV files saved by `backup-csv.util.ts`, links built from `APP_ORIGIN`.

### S3 Azure Functions API
- paths: `api/src/**`
- reached by: P1
- input: anonymous GET `/api/health`.
- invariants:
  - I11 Returns only the server time; no data, no secrets. Enforced: `api/src/lib/health.ts` `health`.
- sinks: none.

### S4 Firebase functions
- paths: `functions/src/**`
- reached by: P5, triggered by P2/P3 deletes; P4 via `system/usageWatch`
- input: deleted documents and their path parameters; schedules; Cloud Monitoring figures; `system/usageWatch`.
- invariants:
  - I12 Deleting `rooms/{id}` erases everything under it and its code. Enforced: `functions/src/lib/room-eraser.ts`.
  - I13 A leaver's votes are erased; a vote cast after rejoining is kept; the work is bounded by the votes the leaver cast. Enforced: `functions/src/index.ts` `eraseLeaversVotes`, `functions/src/lib/room-eraser.ts` `eraseVotes`; `firestore.rules` `match /votes/{uid}` (`uid`, `roomId`).
  - I14 The pause saves the live ruleset before releasing deny-all rules and reopens it the next Pacific day, or the next month once the monthly limit is reached; it fails open. Enforced: `functions/src/lib/usage-watch.ts` `checkUsage`, `shouldPause`.
  - I15 At most 5 instances per function. Enforced: `functions/src/index.ts` `setGlobalOptions`.
- sinks: admin deletes, Firestore rules releases.

### S5 Build and deploy
- paths: `.github/workflows/**`, `scripts/**`, `firebase.json`, `.firebaserc`
- reached by: P4; pull requests from forks (assumed: the repository is public)
- input: pushes, pull requests, repository secrets.
- invariants:
  - I16 Rules deploy only on push to `main` or by hand, never from a pull request. Enforced: `.github/workflows/azure-static-web-apps.yml` `Deploy Firestore rules`.
  - I17 The Firebase web config is written at build time and never committed. Enforced: `scripts/write-runtime-config.mjs`, `.gitignore`.
- sinks: deploys to the live Firebase project and Azure.

## Global invariants
- G1 Every client request carries a valid App Check token (enforced in the Firebase console, not in the repository). (assumed)
- G2 No production code uses Promises outside `core/backends` and entry points (lint). Enforced: `eslint.config.mjs`.
