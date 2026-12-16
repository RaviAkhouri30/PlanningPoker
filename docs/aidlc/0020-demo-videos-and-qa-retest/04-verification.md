# 04 · Verification — Demo videos and QA re-test

Run on 2026-12-17, branch `feat/demo-videos`, version 1.17.0.

| Check                  | Result                                                                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`       | ✔ format, lint (0 problems), diagrams, typecheck, 159 unit files (statements 99.77 %, branches 96.82 %, functions 99.54 %, lines 99.83 %), API 6 tests (100 %), build |
| `npm run e2e`          | ✔ 96 passed (desktop, tablet, mobile), including the new `landing.e2e.ts`                                                                                             |
| `npm run test:rules`   | ✔ 76 passed                                                                                                                                                           |
| `npm run e2e:firebase` | ✔ 15 passed                                                                                                                                                           |
| Manual                 | No YouTube request before play; after play the tour and the Short play inline (desktop, phone)                                                                        |
| Sonar, Lighthouse      | Not run locally: run on the staging site before release                                                                                                               |
