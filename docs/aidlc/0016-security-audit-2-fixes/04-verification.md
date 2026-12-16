# 04 · Verification — Security audit 2 fixes

Run on 2026-12-16 on branch `fix/security-audit-2`, before any deploy.

| Check                    | Result                                                                                                                                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`         | ✔ format, lint, 27 diagrams, typecheck, 633 unit tests (99.71 % statements, 96.61 % branches, 99.24 % functions, 99.85 % lines), API 6 tests, build                                                                                                                                                   |
| `npm run test:rules`     | ✔ 64 tests; `audit-limits.rules.spec.ts` covers legacy rooms, codes and seats, short ids, the 1 s seat limit, a missing or wrong stamp, empty writes, presence, role pace, vote fields, and vote writes or deletes without the seat change                                                            |
| `npm run test:functions` | ✔ 62 tests, 95.85 % statements, 96.1 % branches: the leaver erase by query (a vote without the fields is untouched, which proves no round walk), the legacy job (dry run, delete with the marker, current rooms kept, a failure reported and skipped), the shared deletion batch and its precondition |
| `npm run e2e`            | ✔ 75 tests on desktop, tablet and mobile. The "Creating a room" console errors come from the room-limit test, which is refused on purpose                                                                                                                                                             |
| `npm run e2e:firebase`   | ✔ 9 tests on the emulators: two browsers join, vote, flip and leave under the new rules                                                                                                                                                                                                               |

## Acceptance criteria

| Criterion                                                           | Evidence                                                                                                                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Leaver erase bounded by the leaver's own votes                      | `room-eraser.spec.ts`: "should look votes up by roomId and uid, not round by round"                                                                                |
| Legacy codes and ids refused                                        | rules: legacy `get` and seat create denied; app: `room-id.util.spec.ts`, guard and join specs                                                                      |
| Every legacy room erased through the marker                         | `legacy-rooms.spec.ts` (room deleted with its marker); `eraseDeletedRoom` erases the rest, covered by `room-eraser.spec.ts` since 1.14.1                           |
| A saved legacy room shows as retired and can be forgotten           | `my-rooms.view-model.spec.ts`, `saved-room-list.component.spec.ts`, `room-removal.service.spec.ts`                                                                 |
| Seat edit or vote change within 1 s refused; normal use not refused | rules tests; `vote-pacer.spec.ts`, `room-commands.spec.ts` (fast changes are spaced, a waiting vote is dropped at the flip); e2e journeys vote right after joining |
| F-05abfea6df recorded as accepted                                   | ADR-0017 §4, `THREAT-MODEL.md` N1                                                                                                                                  |

## Not proven here

- The index build and the `retire:legacy` run on the live project. Both are owner steps in
  [05-operations.md](05-operations.md).
- The audit hasn't been run again on 1.14.2. A diff review of this change is the cheap next check.
- Sonar and Lighthouse weren't run; the UI change is small (one label, two hidden actions).
