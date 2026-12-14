# 04 · Verification — Privacy and deletion

Run on 2026-12-14, on the final code, before any deploy.

| Check                    | Result                                                                     |
| ------------------------ | -------------------------------------------------------------------------- |
| `npm run verify`         | ✔ 498 unit tests, 99.8 % statements, 96.3 % branches; api 6 tests; build   |
| `npm run test:rules`     | ✔ 24 tests, 5 of them new (who may delete a room or a seat)                |
| `npm run test:functions` | ✔ 17 tests, 98.6 % statements, 96.4 % branches                             |
| `npm run e2e`            | ✔ 60 tests on desktop, tablet and mobile, with axe scans of the new screens |
| `npm run e2e:firebase`   | ✔ 9 tests, two browsers and the functions on the emulators                 |

The two-browser test leaves a room and checks the vote is gone, then deletes the room and checks
that no people, stories or votes are left. It found a real bug, now fixed: a vote cast in the same
second as leaving was kept (see `03-construction.md`).

## Not proven here

- The functions have never run in the real project, and its Firestore region is not confirmed.
- The schedule itself: the job was run by hand in tests; the emulator doesn't run schedules.
- `npm audit`: 31 findings, the same as before this change, one critical in production dependencies.
- Lighthouse and SonarQube were not run.
