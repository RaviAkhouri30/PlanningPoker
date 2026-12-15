# 01 · Inception — Security audit fixes

## Problem / goal

A security audit of 1.14.0 (2026-12-15) confirmed five low-severity defects. The owner asked to
"fix all". Report: kept outside the repository (`~/security-audit-skill/PlanITPoker/run-1/`).

## User stories

1. As a player, my unrevealed votes stay secret even in the seconds after the room is deleted.
2. As the owner, a month of attacks can't take the bill past the budget.
3. As someone opening a backup, nothing another guest typed runs as a formula.
4. As a team, nobody finds our room by guessing its code.
5. As the owner, nothing is left behind when a room is erased.

## Acceptance criteria

- Each fix has rules, unit or function tests that fail without it.
- Old rooms (6-character codes and ids) keep working.

## Risks & open questions

- Open tabs from 1.14.0 can't delete a room until they reload.
- The monthly figures come from Cloud Monitoring like the daily ones; unchecked on the live project.

**Approval:** approved by the owner on 2026-12-15 ("fix all").
