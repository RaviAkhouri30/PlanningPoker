# 05 · Operations — UX polish and terms re-acceptance

- **Version:** 1.15.0 (minor: new behaviour). Bumped with `npm version 1.15.0 --no-git-tag-version`.
  `release:minor` would commit and tag, and the owner makes the commits.
- **CHANGELOG entry:** ☑
- **Deploy notes:** front end only. No rules, index or function change. Merging to `main`
  deploys the site through CI.
- **Behaviour on release:** `TERMS_VERSION` is unchanged (`2026-12-14`). Guests who accepted it
  see no dialog. Guests with rooms saved from before 1.13.0, and no acceptance, see "Please accept
  our terms" the next time they open one of those rooms.
- **Monitoring:** nothing new. The dialog writes only to the browser.
- **Rollback:** redeploy tag `v1.14.2`. Acceptances stored by 1.15.0 use the same key and value,
  so nothing needs cleaning up.
