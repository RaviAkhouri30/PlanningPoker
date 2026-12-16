# 04 · Verification — Rate limits

Run on 2026-12-15, on branch `feat/rate-limits`, before any deploy.

| Check                    | Result                                                                                                                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`         | ✔ 614 unit tests, 99.7 % statements, 96.6 % branches; api 6 tests; lint; build                                                                                                         |
| `npm run test:rules`     | ✔ 46 tests: each new limit allowed and refused, and the paused rules refuse everything                                                                                                 |
| `npm run test:functions` | ✔ 46 tests, 95.8 % statements, 93.9 % branches: pause, reopen, deploy during a pause, owner commands, fail open                                                                        |
| `npm run e2e`            | ✔ 75 tests on desktop, tablet and mobile, including the 30-second room limit                                                                                                           |
| `npm run e2e:firebase`   | ✔ 9 tests on a rerun. On the first run, desktop's deletion journey timed out waiting for `eraseLeaversVotes`, then passed on its own in 10 s; tablet and mobile passed in the same run |

## Not proven here

- `watchUsage` has never run against Google's real APIs: Cloud Monitoring's figures and the Rules
  API were stubbed. The first live day should be watched in the logs ("Usage today").
- The emulator doesn't run schedules; checks were run by hand in tests.
- Mumbai's Firestore prices come from secondary sources; Google's price page couldn't be fetched.
- `npm audit --omit=dev`: 1 critical, the same one as in 1.13.0; this change adds no dependency.
- Lighthouse and SonarQube were not run.
