# 03 · Construction — Privacy and deletion

| Date       | Decision                                                              | Why                                                                                                  |
| ---------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 2026-12-14 | Only the moderator's Forget deletes the room                          | Otherwise any player could delete the whole team's room                                              |
| 2026-12-14 | Terms are a step before the join form, not a box on it                | Opening a room link signs the visitor in before the form shows                                       |
| 2026-12-14 | Firebase functions, not Azure                                         | No timer on Static Web Apps' functions; a separate app needs a service-account key                   |
| 2026-12-14 | Leaving compares votes with the person's new seat, not the event time | The emulator rounds event times down to the second, which kept a vote cast in that second            |
| 2026-12-14 | The story notes field stays, with the warning                         | The owner's call: keep it, and say in the terms and the privacy policy that it is optional and saved |
| 2026-12-14 | The terms ask under-18s for a parent's or guardian's agreement        | India's DPDP Act treats under-18s as children                                                        |
| 2026-12-14 | Released as 1.13.0, after merging 1.10.3 to 1.12.1                    | This was built on 1.10.2; `main` had moved on, and had used 1.11.0, AIDLC 0012 and ADR-0013          |
| 2026-12-14 | Edit story carries the same warning (`story-caution`)                 | 1.12.0 added editing, a second place to type story text                                              |
| 2026-12-14 | The policy lists remembered room settings and deleting a story        | Both came with 1.12.0                                                                                |

New dependencies: the two font packages (no request to Google); `firebase-admin` and
`firebase-functions`, only in `functions/`.
