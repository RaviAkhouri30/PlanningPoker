# 04 · Verification — UX polish and terms re-acceptance

Run on 2026-12-16 on branch `feat/ux-polish`, before any deploy.

| Check                  | Result                                                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`       | ✔ format, lint, 30 diagrams, typecheck, 659 unit tests (99.72 % statements, 96.71 % branches, 99.25 % functions, 99.85 % lines), API 6 tests, build within budgets                                                              |
| `npm run e2e`          | ✔ 78 tests on desktop, tablet and mobile, with axe scans                                                                                                                                                                        |
| `npm run e2e:firebase` | ✔ 12 tests on the emulators, including the terms dialog after a reload. The first run failed once on desktop: the seat-erase journey's `page.goto` was aborted (`ERR_ABORTED`). It passed on tablet, mobile and a desktop rerun |
| `npm run test:rules`   | Not run: no rules or data change                                                                                                                                                                                                |
| Sonar, Lighthouse      | Not run                                                                                                                                                                                                                         |

A manual walkthrough on the Fake backend (desktop 1440×900, iPad, Pixel 7) found the issues in
[01-inception.md](01-inception.md). The terms dialog was shot in both of its versions. New colour
pairs, both themes: danger text on its wash 5.4:1 light and 7.0:1 dark; the estimate button 5.9:1
light and 5.3:1 dark; coral on the dark band 6.8:1.

## Acceptance criteria

| #   | Evidence                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `legal.e2e.ts` "should create no room until the terms are accepted" (message, toast, focus, axe); `landing.view-model.spec.ts` toast tests; `focus-invalid.directive.spec.ts`                                                                    |
| 2   | `legal.e2e.ts` "should ask for the terms again for every new room"; `landing.view-model.spec.ts` "unticked for every new room"                                                                                                                   |
| 3   | `landing.view-model.spec.ts` "should look a code up without the box…"                                                                                                                                                                            |
| 4   | `_forms.scss`, `terms-check.component.spec.ts` (`is-invalid`); contrast figures above                                                                                                                                                            |
| 5   | `custom-estimate.component.spec.ts` (hint, invalid group); `room-flow.e2e.ts` custom estimate journey; mobile measure: the results panel is 338 px wide in a 338 px table                                                                        |
| 6   | `firebase-room.e2e.ts` "should ask a returning guest…" (Escape, missed tick, accept, legacy copy, axe); `terms-update.view-model.spec.ts`, `terms-update-dialog.component.spec.ts`, `room-member.guard.spec.ts` (newcomer, outdated, saved room) |
| 7   | `results-panel.component.spec.ts` "singular and plural"                                                                                                                                                                                          |
| 8   | `poker-table.component.spec.ts` no-players tests; `room-flow.e2e.ts` facilitator journey                                                                                                                                                         |
| 9   | Screenshots; the e2e header locators still find "Add story" and "My rooms" by name on mobile                                                                                                                                                     |
