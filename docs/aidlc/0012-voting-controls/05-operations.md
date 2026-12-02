# 05 · Operations — Voting controls and story management

## Release

- Version: **1.12.0** (2026-12-01).
- **Deployed 2026-12-02.** The site went out on the merge to `main` (PR #3, Azure Static Web Apps
  run on `1cf03da`). The rules followed shortly after, published by the owner from the Firebase
  console (Firestore → Rules, pasted from `main`), because `npm run deploy:rules` needed a machine
  with a Firebase login. Room creation could fail in the gap between the two; the owner confirmed
  the live site works once the rules were published.
- Lesson: the site deploys on every merge, so a release with a rules change needs the rules
  published **before** merging. Since 1.12.1 CI does this: the rules deploy before the site on
  every merge (ADR-0013).
- **Rules change**: deploy `firestore.rules` with the site (`npm run deploy:rules`, owner only).
  Order matters: deploy the rules **first**. The new client writes `autoStartNext` on room
  creation and the new statuses, which the old rules refuse ("missing or insufficient
  permissions" on Create room). The new rules accept everything the 1.11 client writes, so
  rules-first is safe.
- Existing rooms: no migration. They have no `autoStartNext` (read as off) and keep their lock.
  A room open mid-round keeps its story on the table.

## Monitoring

- Rule denials in the Firestore usage tab: a rise right after the deploy means the client went out
  before the rules.

## Rollback

- Redeploy 1.11.0 (site) and the previous `firestore.rules`. Stories given a new status by hand
  would then read as "To estimate" in the old client (it falls back on unknown statuses), and the
  old rules would refuse edits to those stories until their status is set back.
