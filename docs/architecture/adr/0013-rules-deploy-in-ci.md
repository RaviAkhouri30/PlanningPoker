# ADR-0013: Deploy the Firestore rules from CI

- **Status:** Accepted
- **Date:** 2026-12-02
- **Version:** 1.12.1

## Context

The site deploys on every merge to `main` (ADR-0009), but `firestore.rules` went out only when the
owner ran `npm run deploy:rules` on a machine logged in to Firebase. In 1.12.0 the new site wrote
a field (`autoStartNext`) that the old rules refused, so creating a room failed between the site
deploy and the rules deploy, and the owner, away from their laptop, had to paste the rules into
the Firebase console from a phone (AIDLC 0012, operations).

## Decision

- The site workflow deploys the rules and indexes on every **push to `main`**, after the emulator
  rules tests pass and **before** the site deploy. A failed rules deploy stops the site deploy, so
  the site never runs ahead of its rules. Pull requests never deploy rules: their preview sites
  share the live Firebase project.
- A second workflow, `firestore-rules.yml`, deploys the rules alone on demand (`workflow_dispatch`,
  usable from the GitHub mobile app), after the same tests.
- CI signs in as a dedicated **service account** with only what a rules deploy needs (Firebase
  Rules Admin, Cloud Datastore Index Admin, Service Usage Consumer). Its JSON key is the
  `FIREBASE_SERVICE_ACCOUNT` repository secret; `scripts/deploy-rules-ci.sh` writes it to the
  runner's temp folder for the deploy only and always removes it.
- Until the secret exists, the site workflow skips the rules with a warning (the site still
  deploys), and the manual workflow fails.

Merging to `main` is the owner's go-ahead for the deploy (CLAUDE.md §10): it is the same act that
already deploys the site.

## Consequences

- Rules and site ship together, in the right order; no laptop needed.
- A long-lived key lives in GitHub secrets. Rotate it if it may have leaked, and keep the account's
  roles minimal. A keyless setup (Workload Identity Federation with
  `google-github-actions/auth`) is the follow-up if the key becomes a concern.
- A rules change that the _old_ site can't live with would now break the old site for the minute
  before the new one is live; rules have so far only been widened before narrowing, which keeps
  this safe.
