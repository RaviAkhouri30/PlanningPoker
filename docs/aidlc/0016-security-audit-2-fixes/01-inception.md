# 01 · Inception — Security audit 2 fixes

## Problem / goal

A second security audit on 2026-12-15 reviewed the 1.14.1 working tree: unit review of all 33
units, second checks, cross-unit pass, dependency, history and variant passes, plus a diff review of
the 1.14.1 change. The report is kept outside the repository
(`~/security-audit-skill/PlanITPoker/run-2/FINAL-REPORT.md`, `diff-1/`). It left four findings open:

| Id                          | Severity | Finding                                                                                                                                                                                                             | Owner's decision                                                       |
| --------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| F-2e0727ecb2                | medium   | Each seat deletion makes `eraseLeaversVotes` read every round of the room, and nothing caps the rounds, so a moderator can make the owner pay about 2N reads per join-and-leave and reach the shared pause cheaply. | Fix (new; in scope by default)                                         |
| F-dc0e22dec9 / X-85a27877d5 | low      | Rooms from before 1.14.1 keep 6-character codes and ids, about 30 bits, which can still be guessed.                                                                                                                 | **Wipe**: delete every legacy room, with no migration and no redirect. |
| F-c4ec1d9ac0                | low      | Only `lastSeenAt` is rate-limited on a seat: other seat edits, and changing a vote, are unlimited.                                                                                                                  | Limit to **one per second** per guest.                                 |
| F-05abfea6df                | medium   | Any visitor's traffic counts toward the one project-wide daily (and, since 1.14.1, monthly) pause. Rules can't count reads per user.                                                                                | **Accept** and document as a residual risk.                            |

## User stories

1. As the owner, one guest can't make the clean-up functions read far more than they wrote.
2. As a team, nobody finds our room by guessing its code or link: every room has an 8-character
   code and a 12-character random id, and nothing older is reachable.
3. As the owner, a guest can't rewrite their seat or vote in a tight loop.
4. As the owner, the accepted limits of the usage pause are written down where the next audit and
   the next maintainer will read them.

## Acceptance criteria

- `eraseLeaversVotes` work for one leave is bounded and doesn't grow with the number of rounds in the
  room, or the rounds and leave/rejoin cycles are capped in the rules. Function tests show the bound.
- After the release, the rules refuse a `get` of a legacy room code (`XXXX-XX`) and of a room whose
  random id part is shorter than 12 characters. The join form accepts only 8-character codes.
- Every legacy room, with everything under it and its code, is erased. It goes through the existing
  `deletedRooms` marker and `eraseDeletedRoom`, so nothing is left behind.
- A legacy room saved in My rooms shows as gone. Nothing crashes, and the room can be forgotten.
- A seat edit or a vote change less than a second after the previous one is refused by the rules.
  Normal use (one click per card, one name edit) is never refused. Rules tests cover each allow and
  deny.
- ADR-0016's follow-up (or a new ADR-0017) records F-05abfea6df as accepted, and why.
- Unit, rules and function tests fail without each fix. `npm run verify`, `e2e`, `test:rules`,
  `test:functions` and `e2e:firebase` pass.

## Units of work

1. Bound the leaver erase (F-2e0727ecb2): the approach is chosen in design.
2. Retire legacy rooms (F-dc0e22dec9): rules refuse legacy codes and ids, the client drops the
   legacy code length, and the functions erase the legacy rooms.
3. Rate-limit seat edits and vote changes to one per second (F-c4ec1d9ac0).
4. Document the accepted global-pause risk (F-05abfea6df).
5. Docs and diagrams, version and CHANGELOG, threat model (I7, I13, I6).

## Risks & open questions

- **Data loss (accepted by the owner).** Wiping legacy rooms permanently deletes their stories,
  estimates and votes. They live in Firestore, not in the browser, which keeps only the room list.
  Teams who want them should export a CSV backup before the release; say so in the release note.
- **The wipe runs on the live project.** Deploying the functions and rules, and running the erase,
  need the owner's explicit OK at that time (CLAUDE.md §10).
- **Old links break at once.** As soon as the rules deploy, a legacy link or code reads as "no such
  room", even before the erase has finished.
- **1 s limit and fast clicks.** A second card change inside a second is refused. Design must decide
  whether the client waits, debounces, or shows the error toast.
- **Version.** Proposed **1.14.2** (security fixes, PATCH). Retiring old links could be read as
  breaking; the owner decides.
- **Prerequisite.** 1.14.1 (AIDLC 0015) is still uncommitted on `fix/security-audit`. It must be
  committed before construction starts, on a new branch from it.

**Approval:** approved by the owner on 2026-12-15.
