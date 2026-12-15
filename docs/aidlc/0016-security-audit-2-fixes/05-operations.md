# 05 · Operations — Security audit 2 fixes

## Release

- Version: **1.14.2** (patch: fixes). Not deployed yet.
- **Ship 1.14.1 and 1.14.2 together.** 1.14.1 was never deployed. Releasing both at once means
  every vote without `uid` or `roomId` sits in a legacy room, and the job below erases those rooms.

### Before

- Release note to teams: rooms with a 6-character code (`XXXX-XX`) are retired by this release.
  Export a CSV backup from My rooms first.

### Order (each live step needs the owner's explicit OK)

1. `npm run deploy:functions`. This deploys the new leaver erase (it queries by `roomId` and
   `uid`).
2. Merge to `main`. CI deploys the rules and the `votes` (`roomId`, `uid`) index, then the site.
   The index builds in a few minutes. Until then, `eraseLeaversVotes` fails and retries
   (`retry: true`).
3. Retire legacy rooms (the owner, with application-default credentials):
   ```bash
   npm --prefix functions run retire:legacy -- --project planningpoker-6bc64        # dry run: prints the count
   npm --prefix functions run retire:legacy -- --project planningpoker-6bc64 --yes  # deletes
   ```
   Each room is deleted with its `deletedRooms` mark. `eraseDeletedRoom` then erases everything
   under it, and its code. Running it again finds nothing.

### After

- Tabs left open on an older version can't vote or edit until they reload.

## Monitoring

- `eraseLeaversVotes` errors in the first minutes mean the index is still building. If they last
  longer, check the index in the Firebase console.
- `eraseDeletedRoom` runs once per retired room. Watch for errors after step 3.
- Usage figures ("Usage today") should not move noticeably. The vote pacing adds no writes.

## Rollback

- Roll back the rules, the functions and the site together. The 1.14.1 rules refuse a vote with
  `uid` or `roomId`, so a 1.14.2 site needs the 1.14.2 rules. Under the 1.14.2 rules, a 1.14.1 site
  can't vote: its votes lack the new fields and the seat stamp.
- Retired rooms can't be restored. The rollback of the rules doesn't bring them back.
