# 04 · Verification — QA report fixes

| Check                  | Result                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`       | ✔ format, lint (0/0), 33 diagrams, typecheck, 894 unit tests (lines 99.8 %, branches 96.8 %, functions 99.4 %), api tests, build within budgets |
| `npm run e2e`          | ✔ 87 passed (desktop, tablet, mobile), including the new `not-found.e2e.ts` and the negative-estimate step                                      |
| `npm run test:rules`   | ✔ 75 passed, including "should refuse a negative estimate…"                                                                                     |
| `npm run e2e:firebase` | ✔ 15 passed                                                                                                                                     |
| Screenshots            | Settle card with `12345678`; phone header at 320, 375 and 414 px (code shown in full); create button with a long name                           |
| Sonar                  | Not run                                                                                                                                         |
| Lighthouse             | Not run; the landing page loads nothing new before the terms box is ticked                                                                      |
| Azure routing          | To check on the pull request's staging site (see 05)                                                                                            |
