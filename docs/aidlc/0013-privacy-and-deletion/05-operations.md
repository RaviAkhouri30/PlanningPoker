# 05 · Operations — Privacy and deletion

## Release

- Version: **1.13.0**. Not deployed yet.
- Order: `npm run deploy:functions`, then push `main`: CI deploys the rules and then the site
  (ADR-0013). Without the `FIREBASE_SERVICE_ACCOUNT` secret CI skips the rules, so run
  `npm run deploy:rules` before pushing. Steps and checks:
  [pre-launch checklist](../../operations/pre-launch-checklist.md), section 5.

## Monitoring

- Firebase console → Functions: errors of `eraseDeletedRoom` and `eraseLeaversVotes` mean data that
  should be gone may not be. `deleteInactiveData` logs how many rooms and guests it deleted each day.

## Rollback

- Site: redeploy the previous commit. Rules: deploy the previous `firestore.rules`.
- Stop the daily clean-up: pause its job in Google Cloud console → Cloud Scheduler.
- Deleted data can't be brought back.

## Keep in step

- The privacy policy describes the code. A new provider, field or retention period changes both, and
  `TERMS_VERSION` when people should agree again. `INACTIVE_MONTHS` exists in the app and in
  `functions/`.
