# Data model

All documents live in Cloud Firestore. Ids are strings; times are server timestamps written with
the `SERVER_TIME` sentinel. `firestore.rules` checks every write's shape, sizes and enum values,
and `tests/rules` covers each allow and deny.

```mermaid
erDiagram
  ROOM ||--o{ PARTICIPANT : "participants/{uid}"
  ROOM ||--o{ STORY : "stories/{storyId}"
  ROOM ||--o{ ROUND : "rounds/{round}"
  ROUND ||--o{ VOTE : "votes/{uid}"
  ROOM_CODE }o--|| ROOM : "roomId"
  ROOM ||--o{ COUNTER : "counters/{people|stories}"
  GUEST ||--o{ ROOM : "lastRoomId"
  ROOM {
    string name
    string code
    string moderatorUid
    string moderatorName
    string deck
    bool autoReveal
    bool autoStartNext
    bool changeAfterFlip
    bool spectatorsByDefault
    int timerSeconds
    bool lockOnTimeUp
    string activeStoryId
    int round
    bool revealed
    timestamp roundStartedAt
    timestamp createdAt
  }
  PARTICIPANT {
    string displayName
    int colour
    string role
    string avatar
    int votedRound
    timestamp joinedAt
    timestamp lastSeenAt
    timestamp leftAt
    timestamp changedAt
  }
  STORY {
    string key
    string title
    string description
    number order
    string status
    string estimate
    int rounds
    timestamp createdAt
  }
  ROUND {
    string storyId
    bool revealed
    timestamp revealedAt
  }
  VOTE {
    string value
    timestamp castAt
    string uid
    string roomId
  }
  ROOM_CODE {
    string roomId
  }
  COUNTER {
    int count
    string last
    timestamp at
  }
  GUEST {
    int rooms
    timestamp windowStartedAt
    timestamp lastRoomAt
    string lastRoomId
  }
```

## Documents

| Path                                        | Fields and limits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rooms/{roomId}`                            | `roomId` = slug of the name + 12 random characters (6 before 1.14.1, ADR-0016; such legacy rooms are retired in 1.14.2 and the rules refuse other ids, ADR-0017). `name` 1–60, `moderatorName` 1–40, `deck` one of `mfib`, `fib`, `tshirt`, `pow2`; `round` starts at 1; `activeStoryId` is the story on the table, `null` between rounds (no votes then); `timerSeconds` 30–600 and `lockOnTimeUp` (optional: older rooms read 60 and true; new rooms start with the lock off); `autoStartNext` (optional: off when missing) starts the next story to estimate once one is settled; `changeAfterFlip` (optional: off when missing; on for a new room unless this browser turned it off last, since 1.16.0) lets players change a cast card after the flip until the estimate is settled (ADR-0020) |
| `roomCodes/{code}`                          | `{ roomId }`. Code `XXXX-XXXX` from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no 0, O, 1, I, L); the rules refuse looking up any other form, so the `XXXX-XX` codes of legacy rooms no longer open anything (ADR-0017)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `rooms/{roomId}/participants/{uid}`         | `displayName` 1–40, `colour` 0–5, `role` `player` or `spectator`, `avatar` one of the 16 animal ids (optional: older seats have none), `votedRound` = the round you voted in, or null; `changedAt` = the time of the last change other than presence (not set on a new seat, ADR-0017)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `rooms/{roomId}/stories/{storyId}`          | `key` 1–16, `title` 1–200, `description` ≤ 2000, `status` `pending` (to estimate), `done` (estimated: only from accepting a card), or set by hand: `skipped`, `needs-info`, `blocked`, `deferred`, `split`, `dropped`; `estimate` a card or null                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `rooms/{roomId}/rounds/{round}`             | Created by the moderator at the flip. Its existence unlocks the round's votes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `rooms/{roomId}/rounds/{round}/votes/{uid}` | `value` one card of the room's deck, `castAt`, `uid` and `roomId` (the path's, so the clean-up finds a leaver's votes with one query, ADR-0017)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

A new round is `round + 1`: old rounds stay for the later summary, until the room is deleted.
"Stop voting" also moves the round on, with `activeStoryId: null`: the cards already played stay
with a round that is never revealed, so they are dropped and stay secret.

The moderator's room settings (deck, auto-reveal, auto-start, join role, countdown and lock) are
also kept in their browser (`planning-poker.room-defaults`, `RoomDefaultsService`), so their next
room starts with the same ones. That is a per-browser preference, not a Firestore document.

## Deletion and retention (ADR-0014)

| What                          | When                                               | How                                                                                                                                         |
| ----------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| A room and everything in it   | Its moderator forgets it, or 12 months without use | `rooms/{id}` is deleted; `eraseDeletedRoom` does the rest                                                                                   |
| One person's seat and votes   | A player or spectator forgets the room             | Their seat is deleted; `eraseLeaversVotes` finds their votes by `roomId` and `uid` (index on the `votes` collection group) and deletes them |
| A legacy room (before 1.14.1) | Once, when the owner runs `retire:legacy`          | Deleted with its `deletedRooms` mark, as the clean-up does; `eraseDeletedRoom` does the rest (ADR-0017)                                     |
| A guest account and its name  | 12 months without use                              | `deleteInactiveData`, daily                                                                                                                 |

## Usage limits (ADR-0015)

| Path                              | Fields and limits                                                                                                                                                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rooms/{roomId}/counters/people`  | `count` ≤ 50, `last` = the seat that came or went, `at` = that commit's time. Changes by ±1 only, in the same batch as the seat, and only while the room exists; anyone signed in                                       |
| `rooms/{roomId}/counters/stories` | The same for stories, `count` ≤ 200; the moderator only                                                                                                                                                                 |
| `guests/{uid}`                    | Rooms this guest created: `rooms` ≤ 20 since `windowStartedAt` (a new window after a day), `lastRoomAt` ≥ 30 s apart, `lastRoomId`. Own only; deleted 2 days after the last room                                        |
| `deletedRooms/{roomId}`           | `deletedAt`. Written with the room's deletion, by its moderator or the clean-up; removed by `eraseDeletedRoom` once the room is erased. While it exists nobody may create the room again (ADR-0016). No client reads it |
| `system/usageWatch`               | The daily pause's record (`openRules`, `pausedOn`, `liftedOn`, `command`): functions and the console only, no client                                                                                                    |

A seat's `lastSeenAt` may move at most once every 20 seconds. Its `leftAt` (the tab closed or left
the room, ADR-0023) may be cleared at any time, or set to the request time at most once every 5
seconds. Any other change to a seat (a vote,
a profile edit, a role change) sets `changedAt` to the request time, at least 1 second after the
previous one; a vote write or delete needs that seat change in the same batch, and a write that
changes nothing is refused (ADR-0017).

## Who may do what

| Document    | Read                                                       | Write                                                                                                                                                                                                                                                                                                                               |
| ----------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| room        | `get` by anyone signed in, current ids only; never `list`  | create as its moderator, with its code and own seat in the same batch; update by the moderator: the round moves by exactly one, the flip needs its round marker; delete by the moderator                                                                                                                                            |
| roomCode    | `get` by anyone signed in, `XXXX-XXXX` only; never `list`  | create only with its room; never changed                                                                                                                                                                                                                                                                                            |
| participant | anyone signed in (the join page shows who is in)           | your own seat, at most one change a second besides presence; `votedRound` only to the room's current round; delete your own (leaving); the moderator may change `role` and remove people                                                                                                                                            |
| story       | participants                                               | the moderator: add (always `pending`), edit, set a status, delete                                                                                                                                                                                                                                                                   |
| round       | participants                                               | the moderator, for the current round, together with `revealed: true` on the room                                                                                                                                                                                                                                                    |
| vote        | your own always; others' only once the round marker exists | your own, as a player, while the round is open (a story on the table, not flipped, in time), with a card of the deck, marking your seat in the same batch (its `changedAt` too); after the flip, only a change to a card you already cast, and only while the room allows it and the round's story is still on the table (ADR-0020) |

So nobody can read another person's card before the flip, even with dev tools (ADR-0008).
