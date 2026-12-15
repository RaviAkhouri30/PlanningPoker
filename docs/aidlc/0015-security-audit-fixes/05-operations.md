# 05 · Operations — Security audit fixes

## Release

- Version: **1.14.1** (patch: fixes). Not deployed yet.
- Order: `npm run deploy:functions` first (the erase removes the deleted mark; the clean-up writes
  it; the monthly cap), then merge to `main`: CI deploys the rules, then the site.
- Tabs left open from 1.14.0 can't delete a room until they reload.

## Monitoring

- "Usage today" now also logs `month` and `monthLimit`. "Firestore paused for the rest of the
  month" is logged at ERROR, so the existing alert emails it.

## Rollback

- Roll back the rules, the functions and the site together. The 1.14.0 rules refuse creating a
  room with an 8-character code and deleting one with the deleted mark, so a 1.14.1 site needs the
  1.14.1 rules. Rooms that already exist work under both.
