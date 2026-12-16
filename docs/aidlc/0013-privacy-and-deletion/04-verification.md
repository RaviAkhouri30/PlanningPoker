# 04 · Verification — Privacy and deletion

Run on 2026-12-14, on the final code after merging 1.12.1, before any deploy.

| Check                    | Result                                                                      |
| ------------------------ | --------------------------------------------------------------------------- |
| `npm run verify`         | ✔ 574 unit tests, 99.8 % statements, 96.4 % branches; api 6 tests; build    |
| `npm run test:rules`     | ✔ 31 tests, 5 of them new (who may delete a room or a seat)                 |
| `npm run test:functions` | ✔ 17 tests, 98.6 % statements, 96.4 % branches                              |
| `npm run e2e`            | ✔ 72 tests on desktop, tablet and mobile, with axe scans of the new screens |
| `npm run e2e:firebase`   | ✔ 9 tests, two browsers and the functions on the emulators                  |

The two-browser test leaves a room and checks the vote is gone, then deletes the room and checks
that no people, stories or votes are left. It found a real bug, now fixed: a vote cast in the same
second as leaving was kept (see `03-construction.md`).

After the merge three browser tests needed changes, none of them for a fault in the app: the deletion
journey now presses Start voting (1.12.0), and two tests wait for the page to render and its form to
be ready, because they could run ahead of it.

## Not proven here

- The functions have never run in the real project. Its Firestore region is confirmed: `asia-south1`.
- The schedule itself: the job was run by hand in tests; the emulator doesn't run schedules.
- `npm audit`: 31 findings, the same as before this change, one critical in production dependencies.
- Lighthouse and SonarQube were not run.
