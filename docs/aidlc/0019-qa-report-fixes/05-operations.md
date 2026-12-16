# 05 · Operations — QA report fixes

- **Version:** 1.16.2 (patch: bug fixes; bumped with `npm version patch --no-git-tag-version`, so
  nothing was committed)
- **CHANGELOG entry:** ☑
- **Deploy notes:**
  - `firestore.rules` changed (negative estimates). CI deploys the rules before the site on the merge
    to `main` (ADR-0013).
  - On the staging site, check that `curl -sI <staging>/nope` answers `404`, that
    `curl -sI <staging>/r/x` and `/rooms` answer `200` with `X-Robots-Tag: noindex`, and that `/`,
    `/terms` and `/privacy` answer `200`.
  - After release, paste a room link into Slack or Teams to check the preview, and run the URL
    through a link-preview debugger.
  - Owner's console action (finding 8): consider App Check enforcement for Firebase Authentication.
- **Monitoring:** watch the time from "Create room" to the room opening for real users; the 10 s in
  the report came from an automated browser.
- **Rollback:** redeploy tag `v1.16.1`. The rules change is backwards compatible with 1.16.1
  clients.
