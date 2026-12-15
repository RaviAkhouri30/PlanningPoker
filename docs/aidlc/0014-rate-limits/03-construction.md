# 03 · Construction — Rate limits

| Date       | Decision                                                              | Why                                                                                          |
| ---------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 2026-12-15 | Counters are proved with `last` and `at`, not by recounting           | Rules can't count documents; `getAfter` ties the counter to the seat or story in the batch     |
| 2026-12-15 | A counter is a merge, so a missing one starts at 1                     | Rooms from before 1.14.0 have no counters; a migration would need a script on live data       |
| 2026-12-15 | Rejoining no longer stamps `lastSeenAt`                                | The 20 s presence limit would refuse a quick rejoin; the heartbeat keeps presence             |
| 2026-12-15 | Leaving counts out only a seat that exists                             | Forgetting a room you have no seat in must not lower the count                                |
| 2026-12-15 | Only the first try of a room creation may start a new day's count      | A device clock running fast would otherwise keep being refused                                |
| 2026-12-15 | 750,000 weighted units instead of 1,000,000 reads                     | Writes cost about 3 reads, and rules' reads are billed but not in the read count              |
| 2026-12-15 | The pause releases deny-all rules instead of disabling Firestore      | Admin access keeps working, nothing is lost, and undoing it is one rules release               |
| 2026-12-15 | Fail open when usage can't be read, with an ERROR log                 | A Monitoring outage must not close the app; the owner is told                                  |
| 2026-12-15 | The live ruleset's name is saved before the pause                     | A run that fails half way is put right by the next one, and a deploy during a pause is kept   |
| 2026-12-15 | `watchUsage` itself is not run in tests                               | It calls Google's APIs; its parts are tested (`checkUsage` on the emulator, the rest stubbed) |

No new dependencies: `firebase-admin` already has the Rules API, and Monitoring is called with
`fetch` and the function's own credentials.
