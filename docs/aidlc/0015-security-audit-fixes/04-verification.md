# 04 · Verification — Security audit fixes

Run on 2026-12-15, on branch `fix/security-audit`, before any deploy.

| Check                    | Result                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------- |
| `npm run verify`         | ✔ 620 unit tests, 99.7 % statements, 96.6 % branches; api 6 tests; lint; build                        |
| `npm run test:rules`     | ✔ 53 tests, 7 new: the deleted mark, recreating a deleted room, counters in a deleted room, old codes |
| `npm run test:functions` | ✔ 54 tests, 95.5 % statements: the mark written and lifted, the monthly cap                           |
| `npm run e2e`            | ✔ 75 tests on desktop, tablet and mobile                                                              |
| `npm run e2e:firebase`   | ✔ 9 tests: forgetting a room now writes the mark, and the functions erase it                          |

Each new rules guard was removed in turn and the rules tests run again: the recreate and counter
tests failed without them. The guard against creating a room over one's own seat is also covered by
the counter rule, so no test fails without it alone.

## Not proven here

- The monthly figures from Cloud Monitoring on the live project.
- The audit has not been run again on 1.14.1.
