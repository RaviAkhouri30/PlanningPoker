# 05 · Operations — Demo videos and QA re-test

- **Version:** 1.17.0 (minor: a new feature; bumped with `npm version minor --no-git-tag-version`)
- **CHANGELOG entry:** ☑
- **Deploy notes:**
  - `firestore.rules` changed (`leftAt`). CI deploys the rules before the site on the merge to
    `main` (ADR-0013).
  - Owner, in the Firebase console: App Check → APIs → Authentication → **Enforce** (QA #9).
- **Monitoring:** after release, check that the landing page makes no YouTube request before play,
  and that closing a tab marks its seat as away for the other players.
- **Rollback:** redeploy 1.16.2. A seat with a `leftAt` left over is harmless to older clients,
  which ignore the field.
