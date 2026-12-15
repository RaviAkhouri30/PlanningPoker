# 05 · Operations — Rate limits

## Release

- Version: **1.14.0**. Not deployed yet.
- Order: `npm run deploy:functions` first (`watchUsage`, and the quota clean-up), then merge the
  branch to `main`: CI deploys the rules and then the site (ADR-0013). Without the
  `FIREBASE_SERVICE_ACCOUNT` secret CI skips the rules: run `npm run deploy:rules` before merging.
- Tabs left open from 1.13.0 are refused on join, leave and story changes until they reload. Deploy
  at a quiet time.
- Steps and checks: [pre-launch checklist](../../operations/pre-launch-checklist.md), section 6.

## Monitoring

- **Email on a pause (owner, once):** Google Cloud console → Logging → Logs Explorer, query
  `resource.type="cloud_run_revision" resource.labels.service_name="watchusage" severity>=ERROR` → **Create alert**, notify your email.
  It fires on "Firestore paused for the rest of the day" and on "Usage could not be read".
- `watchUsage` logs "Usage today" with the units every 5 minutes: the day's use at a glance.
- The budget alerts (₹1000: 10 %, 50 %, 100 %) stay the last line.

## Lifting or forcing a pause

Firebase console → Firestore → `system/usageWatch` → set `command` to `open` (lift until midnight
Pacific) or `pause` (pause now). It takes effect at the next check, within 5 minutes.

## Rollback

- Stop the pause for good: pause the `watchUsage` job in Google Cloud console → Cloud Scheduler,
  then set `command` to `open` (or deploy the rules) if it is paused.
- Site and rules: redeploy the previous commit and `firestore.rules`. The 1.13.0 rules ignore the
  counters and `guests/`, so going back is safe.

## Keep in step

- The limits are in `usage-limits.constants.ts` and in `firestore.rules`; the daily units in
  `functions/src/lib/usage.constants.ts`.
