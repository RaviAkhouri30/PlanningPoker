# 04 · Verification — UI and UX revamp

Run on 2026-12-16 and again on 2026-12-17 after the hold-to-delete button on branch `feat/ui-revamp`, before any deploy.

| Check                  | Result                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run verify`       | ✔ format, lint, 33 diagrams, typecheck, 862 unit tests (99.73 % statements, 96.79 % branches, 99.42 % functions, 99.82 % lines), API 6 tests, build within budgets (initial 413.18 kB, 95.12 kB transferred) |
| `npm run e2e`          | ✔ 84 tests on desktop, tablet and mobile, with axe scans (cards on the mat and its pager, the first vote landing before the mat moves, change after the flip on by default). Run with `--workers=2`: default-worker runs timed out in random places while Spotlight and OneDrive held the machine at a load average near 29 |
| `npm run test:rules`   | ✔ 74 tests: 9 for changing a vote after the flip, 1 for a new room taking `changeAfterFlip` as a yes or no only |
| `npm run e2e:firebase` | ✔ 15 tests on the emulators: a new room is created with changing after the flip on (through the real rules), and a guest changes a card from the mat's "Your cards" page |
| Sonar, Lighthouse      | Not run: no SonarQube server is configured locally, and Lighthouse is not a dependency of the project                                                                                                                                                              |

Every increment was also shot live on desktop (1440 × 900) and phone (390 × 844): the create
steps, the room and join skeletons, the room in each phase, Room settings, My rooms, the landing
(also under reduced motion) and the legal pages. No page scrolls sideways on the phone
(`scrollWidth` 390).

## Acceptance criteria

| #   | Evidence                                                                                                                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `menu.component.spec.ts` (keyboard, Escape, outside click, flip up); `story-row` spec; `voting-controls.e2e.ts` opens the story menu, with an axe scan                                                     |
| 2   | `hero-form.component.spec.ts` (`inert` while creating), `create-steps.component.spec.ts`                                                                                                                   |
| 3   | `room-skeleton.component.spec.ts` (`aria-busy`, one status naming the room), `pending-room.component.spec.ts`; the fixed table geometry keeps the layout in place on arrival                               |
| 4   | `join-skeleton.component.spec.ts` (`aria-busy` status); join page spec "should draw the join skeleton when the room is still loading"                                                                      |
| 5   | `saved-room-list.component.spec.ts`, `room-menu.spec.ts`, `hold-button.component.spec.ts`; `my-rooms.e2e.ts` forgets through the "Room actions" menu, and a quick click on the hold button deletes nothing |
| 6   | `seat-layout.spec.ts` ("+N", the host seat), `room-table`, `table-seat`, `seat-card` and `room-view.builder` specs; `room-flow.e2e.ts`                                                                     |
| 7   | `card-picker.component.spec.ts` (`aria-pressed`, keys); phone shots: a 5-column grid with no scrolling                                                                                                     |
| 8   | `room-header.component.spec.ts`; e2e header locators by name on mobile                                                                                                                                     |
| 9   | `room-settings.component.spec.ts`; e2e page objects open the sheet; a new room's moderator still facilitates by default                                                                                    |
| 10  | The 1.15.0 journeys all pass in `npm run e2e` and `npm run e2e:firebase`                                                                                                                                   |
| 11  | axe on every e2e page; the coverage and budgets above; Lighthouse not run (see above)                                                                                                                      |
| 12  | `change-after-flip.rules.spec.ts` (9 tests); `room-commands.spec.ts`, `vote-change-notices.spec.ts`, room page spec; `voting-controls.e2e.ts` and `firebase-room.e2e.ts` change-after-flip journeys        |
| 13  | Owner's review, increment 7: `mat-pager.spec.ts` (view model helper and component), `settle-celebration.spec.ts`, `settle-burst`, `sparkles` and directive specs, `room-defaults`/`landing` specs (settings and "I vote too" remembered), the sheet's light dismiss; `voting-controls.e2e.ts` walks the mat's pages |
