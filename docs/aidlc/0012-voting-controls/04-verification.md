# 04 · Verification — Voting controls and story management

Run on 2026-12-01 in the cloud dev container.

| Check                                    | Result                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm run verify`                         | ✔ format, lint (0 warnings), 22 diagrams, typecheck, 531 unit tests, api 6/6, build in budget                                  |
| Coverage                                 | statements 99.77 %, branches 96.3 %, functions 99.44 %, lines 99.89 %                                                          |
| `npm run test:rules`                     | ✔ 26/26 (new `stories.rules.spec.ts`: Start/Stop, no vote between rounds, statuses, edit/delete, auto-start)                   |
| `npm run e2e` (desktop, mobile)          | ✔ 40/40, including `voting-controls.e2e.ts` with axe scans of the idle table, edit and delete dialogs and the open status menu |
| `npm run e2e:firebase` (desktop, mobile) | ✔ 4/4 on the emulators: two browsers, Start voting, votes, flip                                                                |
| Tablet (WebKit)                          | Not run: WebKit is not installed in this container; run `npm run e2e` locally                                                  |
| Lighthouse, Sonar                        | Not run here                                                                                                                   |

## Found and fixed during verification

- The first status menu was an overlay under the ⋮ button; axe `target-size` failed because it
  covered the next row's Vote button. It is now an inline row under the story.
- The deck and the table repeated the same "Press Start voting" line; the deck now says "Cards
  open when voting starts".
