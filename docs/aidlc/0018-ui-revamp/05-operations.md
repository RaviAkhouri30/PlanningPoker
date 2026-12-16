# 05 · Operations — UI and UX revamp

- **Version:** 1.16.0 (minor: new behaviour). Bumped with `npm version minor --no-git-tag-version`.
  `release:minor` would commit and tag, and the owner makes the commits.
- **CHANGELOG entry:** ☑
- **Deploy notes:** `firestore.rules` changes (ADR-0020: `changeAfterFlip` on the room, and the
  vote's `update` allowed after the flip when it is on). CI deploys the rules on the merge to
  `main`, before the site (ADR-0013), so the switch never reaches a browser before the rules that
  accept it. No index or function change.
- **Behaviour on release:** every existing room reads `changeAfterFlip` as off, so cards still
  lock at the flip until a moderator turns it on. Saved room defaults are unchanged.
- **Monitoring:** nothing new. A refused change shows the existing error toast; watch for a rise
  in denied vote writes after the release.
- **Rollback:** redeploy tag `v1.15.0`, then the 1.15.0 `firestore.rules`. Rooms that turned the
  setting on keep a harmless `changeAfterFlip` field: the 1.15.0 rules refuse any change to it
  (it is outside their list of changeable fields), but rooms can still run as before.
