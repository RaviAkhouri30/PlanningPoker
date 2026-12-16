# 02 · Design — Security audit 2 fixes

Inception: [01-inception.md](01-inception.md). Decisions to record: ADR-0017 (below).

## 1. Bound the leaver erase (F-2e0727ecb2)

**Today:** `eraseVotes` lists every `rounds/{n}` of the room (`listDocuments`) and reads
`rounds/{n}/votes/{uid}` in each. That is about 2N reads per leave, where N is the number of rounds.
Nothing caps N or the join-leave loop.

**Change:** find the leaver's votes with a query, so the work is the number of votes they cast
themselves. A vote now also stores who cast it and in which room:

```
rooms/{roomId}/rounds/{round}/votes/{uid}   { value, castAt, uid, roomId }   // uid, roomId new
```

- Rules: a vote create or update needs `uid == {uid}` and `roomId == {roomId}`, so every vote stored
  after the release carries them.
- `eraseVotes(db, roomId, uid)` runs
  `collectionGroup('votes').where('roomId', '==', roomId).where('uid', '==', uid)`, keeps the votes
  with `castAt` before the current seat's `joinedAt` (today's rule, unchanged), and deletes each with
  its `lastUpdateTime` precondition (unchanged).
- `firestore.indexes.json` gains one composite index: collection group `votes`, `roomId` ↑, `uid` ↑.
  It deploys with the rules (ADR-0013).
- **Why not cap the rounds instead?** A cap of R still costs 2R reads per leave and limits long
  sessions. A query costs one read per vote the leaver actually wrote, so the owner never pays more
  than the attacker wrote.
- **Votes without the new fields:** only those cast before the release, and every room that holds
  any is a legacy room that unit 2 erases. This holds only if 1.14.1 and 1.14.2 go live together
  (1.14.1 was never deployed). The release must ship both at once; see Risks.

## 2. Retire legacy rooms (F-dc0e22dec9, X-85a27877d5)

A current room has a code `XXXX-XXXX` and an id `<slug>-<12 random>`. Anything else is legacy.

**Rules** (lasting control, and a block until the erase has finished):

```
function currentRoomId(roomId) {
  return roomId.matches('^[a-z0-9-]{1,32}-[a-hjkmnp-z2-9]{12}$');   // CODE_ALPHABET, lower case
}
match /rooms/{roomId}       get, create:            + currentRoomId(roomId)
  match /participants/{uid} read, create:           + currentRoomId(roomId)
match /roomCodes/{code}     get:                    + code.matches('^[A-Z2-9]{4}-[A-Z2-9]{4}$')
```

A guessed legacy code or id then reads as "no access", and nobody can take a new seat in a legacy
room. Members who already sit in one can still reach it until it is erased, but nobody new can.

**Erase:** a one-off job that the owner runs, not a deployed function, so it adds no surface:

- `functions/src/lib/legacy-rooms.ts`: `deleteLegacyRooms(db, dryRun): Observable<number>` streams
  `rooms` with `.select('code')`. It keeps the ids where `isCurrentRoomId(id)` is false or the code
  isn't 8 characters. Each one is deleted with the same batch as `deleteInactiveRooms`: write the
  `deletedRooms/{id}` marker, then delete the room. The helper is extracted to `room-deletion.ts` and
  shared by both. `eraseDeletedRoom` then erases everything under the room, and its code, as today.
- `functions/src/scripts/retire-legacy-rooms.ts`: a thin entry point (Promise exception, like the
  function entry points). `npm --prefix functions run retire:legacy -- --project <id>` is a dry run
  that prints the count. `--yes` deletes. It uses the owner's application-default credentials. It
  is run against the live project only with the owner's explicit OK.

**App:**

- `room-id.util.ts` gains `isCurrentRoomId(id)`, which mirrors the rules regex.
  `normaliseRoomCode` accepts 8 characters only, and `LEGACY_CODE_TAIL_LENGTH` goes.
- Opening `/r/<legacy id>` shows the existing "room not found" state without a read. The page view
  model checks `isCurrentRoomId` first, so the user sees "gone", not a permission error toast.
- My rooms shows a saved legacy room as gone without a read. Forget removes it from this browser
  only: there's nothing in Firestore to delete or leave.

## 3. One seat edit or vote change per second (F-c4ec1d9ac0)

One limiter per seat: a new seat field `changedAt`. Every change to a seat other than presence must
set `changedAt` to the request time, at least 1 s after the last one. Every vote write and vote
delete must come with such a seat change in the same batch, which the vote flow already does with
`votedRound`.

```
// The seat changes by something other than presence at most once a second.
function editAllowed() {
  let edits = request.resource.data.diff(resource.data).affectedKeys().removeAll(['lastSeenAt']);
  return edits.size() == 0
    || (edits.hasAny(['changedAt']) && request.resource.data.changedAt == request.time
      && request.time > resource.data.get('changedAt', timestamp.value(0)) + duration.value(1, 's'));
}
participants/{uid}
  create:  keys += 'changedAt'; changedAt == request.time
  update (own):  changedOnly([... , 'changedAt']) && presenceAllowed() && editAllowed()
                 && request.resource.data.diff(resource.data).affectedKeys().size() > 0   // no empty writes
  update (moderator, role):  changedOnly(['role', 'changedAt']) && editAllowed()
votes/{uid}
  create, update:  + uid/roomId (unit 1) + getAfter(participantPath(roomId, uid)).data.changedAt == request.time
  delete:          + getAfter(participantPath(roomId, uid)).data.changedAt == request.time
```

- Heartbeats change `lastSeenAt` only, so they keep their 20 s rule and don't touch the limiter.
- A batch that changes nothing on the seat is refused. Today that is a free, billed write.
- Seats from before have no `changedAt`. `get(..., timestamp.value(0))` lets their first edit through.

**App:** `participantFields` and every seat `Update` (join with an existing seat, profile edits,
role changes) add `changedAt: SERVER_TIME`. So do `VotesService.cast` and `retract` on the seat
write. `RoomCommands.pick` waits until `VOTE_GAP_MS` (1,100 ms, in `room.constants.ts`) after the
previous vote write before it sends the next one. A `timer` sits in front of the write inside the
existing `concatMap` queue (comment why), so fast card changes are sent in order instead of being
refused. Profile and role edits are paced by people; a refusal shows the existing error toast.

## 4. Accepted: the shared usage pause (F-05abfea6df)

No code. ADR-0017 records that:

- Rules can't count reads per user, so every request counts toward the one daily or monthly pause.
- App Check and the per-guest write limits (ADR-0015 and this release) bound it.
- The monthly cap knowingly trades availability for the budget.
- A per-guest quota would need reads to go through a backend, a separate feature.

It also records the moderator's room-setting writes as unlimited but not amplified. Each costs the
owner what it costs the attacker, and the pause bounds them.

## Class diagram

```mermaid
classDiagram
  class RoomEraser {
    +eraseRoom(db, roomId, code) Observable~never~
    +eraseVotes(db, roomId, uid) Observable~never~
  }
  class RoomDeletion {
    +deleteRoomWithMarker(db, ref, updateTime) Observable~unknown~
  }
  class InactiveRooms {
    +deleteInactiveRooms(db, cutoff, report) Observable~number~
  }
  class LegacyRooms {
    +deleteLegacyRooms(db, dryRun) Observable~number~
    +isLegacyRoom(id, code) boolean
  }
  InactiveRooms ..> RoomDeletion
  LegacyRooms ..> RoomDeletion
  class VotesService {
    +cast(roomId, round, uid, card) Observable~void~
    +retract(roomId, round, uid) Observable~void~
  }
  class RoomCommands {
    +pick(card) void
  }
  RoomCommands ..> VotesService : one vote write per VOTE_GAP_MS
```

## Sequence diagram: a guest leaves

```mermaid
sequenceDiagram
  participant G as Guest's browser
  participant FS as Firestore (rules)
  participant F as eraseLeaversVotes
  G->>FS: commit [delete seat, counter -1]
  FS-->>F: onDocumentDeleted rooms/R/participants/U
  F->>FS: get seat (rejoined? joinedAt)
  F->>FS: collectionGroup votes where roomId == R and uid == U
  FS-->>F: only U's votes (one per round U voted in)
  loop each vote cast before joinedAt
    F->>FS: delete vote (lastUpdateTime precondition)
  end
```

## Sequence diagram: fast card changes

```mermaid
sequenceDiagram
  participant P as Player
  participant VM as RoomCommands (concatMap queue)
  participant FS as Firestore (rules)
  P->>VM: pick 5
  VM->>FS: commit [vote 5, seat votedRound + changedAt]
  FS-->>VM: ok
  P->>VM: pick 8 (0.3 s later)
  Note over VM: timer until 1.1 s after the last vote write
  VM->>FS: commit [vote 8, seat votedRound + changedAt]
  FS-->>VM: ok (more than 1 s after the last changedAt)
```

## Data model and rules (summary)

| Path                                        | Change                                                                                             |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `rooms/{roomId}`                            | get and create need `currentRoomId(roomId)`                                                        |
| `rooms/{roomId}/participants/{uid}`         | new `changedAt`; read and create need `currentRoomId`; edits limited to 1/s; empty updates refused |
| `rooms/{roomId}/rounds/{round}/votes/{uid}` | new `uid`, `roomId`; every write and delete needs a seat edit in the same batch                    |
| `roomCodes/{code}`                          | get only for `XXXX-XXXX`                                                                           |
| index                                       | collection group `votes` (`roomId`, `uid`)                                                         |

Docs updated in construction: `data-model.md`, `sequence-diagrams.md` (leave, vote), ADR-0017,
`THREAT-MODEL.md` (I6, I7, I13), CHANGELOG.

## Release order (operations)

1. **One release for 1.14.1 and 1.14.2**: votes without `uid`/`roomId` must only exist in legacy
   rooms.
2. Owner deploys the functions (`deploy:functions`) before pushing `main`, as today.
3. The merge to `main` deploys the rules and the index (CI), then the site. Tabs open on the old
   version can't vote or edit until they reload, as noted for 1.14.1.
4. Owner runs `retire:legacy` as a dry run, then with `--yes`, with explicit OK. Until the index is
   built, `eraseLeaversVotes` fails and retries (`retry: true`).

## ADRs raised

- **ADR-0017: Security audit 2 fixes.** Covers the leaver-erase query instead of a round cap, legacy
  rooms retired rather than migrated (the owner's choice, with data loss accepted), one limiter per
  seat at 1 s, and the accepted shared-pause risk.

## Risks

- **The index takes minutes to build** on the live project. Leaves during that window retry.
- **The rules regex must match `createRoomId` exactly** (slug of at most 32 characters, fallback
  `room`). A unit test in the app and a rules test share fixtures, so they can't drift apart.
- **Legacy rooms' members lose them immediately** when the rules deploy, before the erase runs.
  That is the owner's decision; the release note says to export a backup first.

**Approval:** approved by the owner on 2026-12-16.
