# Sequence diagrams

## Create a room

```mermaid
sequenceDiagram
  actor Alex as Alex (moderator)
  participant VM as LandingViewModel
  participant Auth as IAuthService
  participant Rooms as RoomsService
  participant Store as IRealtimeStore
  Alex->>VM: ticks the terms box
  VM->>Auth: prepare() (loads the SDK and starts App Check, once)
  Alex->>VM: name + room name, Create
  VM->>Auth: signInAsGuest(name)
  Auth-->>VM: uid
  VM->>Rooms: create(name, moderator)
  Rooms->>Store: read guests/{uid} once (30 s and 20 a day, ADR-0015)
  Rooms->>Store: commit([room, roomCodes/code, own seat, people counter, guests/{uid}])
  Store-->>Rooms: ok (rules check the batch with getAfter)
  alt created
    VM->>Alex: navigate to /r/{roomId}
  else refused or failed
    VM->>Alex: the reason by the button, which now says Try again
  end
```

## Join by link

```mermaid
sequenceDiagram
  actor Maya
  participant Guard as roomMemberGuard
  participant VM as JoinViewModel
  participant Store as IRealtimeStore
  Maya->>Guard: open /r/{roomId}
  Guard-->>Maya: not in the room, or a newcomer who hasn't accepted the terms: /r/{roomId}/join
  Maya->>VM: accept the terms (until this browser accepts the current version)
  VM->>Store: sign in as a nameless guest
  VM->>Store: watch room + participants (preview, free colour)
  Maya->>VM: name, colour, player, Join
  VM->>Store: signInAsGuest, then set participants/{uid}
  VM->>Maya: navigate to /r/{roomId}
```

## Returning guest, terms changed (ADR-0018)

```mermaid
sequenceDiagram
  actor Alex
  participant Guard as roomMemberGuard
  participant Terms as TermsService
  participant Dialog as TermsUpdateDialog
  Alex->>Guard: open /r/{roomId}
  Guard->>Terms: accepted, outdated, or room saved here?
  Guard-->>Alex: the room (after the seat check)
  Dialog->>Terms: current version accepted?
  Dialog-->>Alex: blocking dialog, Escape keeps it open
  alt tick and Accept and continue
    Alex->>Dialog: accept
    Dialog->>Terms: accept()
  else Leave
    Dialog-->>Alex: /rooms (back up, leave or delete rooms)
  end
```

## Start, stop, vote, flip and settle

```mermaid
sequenceDiagram
  actor Maya
  actor Alex as Alex (moderator)
  participant Store as Firestore
  Alex->>Store: Add stories: commit([stories/{id} pending]) (no round starts)
  Alex->>Store: Start voting: commit([story pending, room.activeStoryId = story, round + 1])
  opt Stop voting
    Alex->>Store: commit([story pending, room.activeStoryId = null, round + 1])
    Note over Maya,Store: cards played stay with a round never revealed: dropped, secret
    Alex->>Store: Start voting again (a fresh round)
  end
  Maya->>Store: commit([votes/{uid} = 5 + uid + roomId, seat.votedRound = round + changedAt])
  opt Maya changes her card within a second
    Note over Maya: the app waits until 1.1 s after her last vote write (rules: one seat change a second)
    Maya->>Store: commit([votes/{uid} = 8, seat.changedAt])
  end
  Alex->>Store: commit([votes/{uid} = 5 + uid + roomId, seat.votedRound = round + changedAt])
  Store-->>Alex: seats show both voted
  Note over Alex: auto-reveal waits 700 ms after the last vote
  Alex->>Store: commit([rounds/{round}, room.revealed = true, story.rounds + 1])
  Store-->>Maya: room.revealed, round marker exists
  Maya->>Store: listen to rounds/{round}/votes (now allowed)
  Store-->>Maya: everyone's cards
  alt auto-start off (default)
    Alex->>Store: Accept 5: commit([story done + estimate, room.activeStoryId = null, round + 1])
    Note over Alex: the next story waits for Start voting
  else auto-start on
    Alex->>Store: Accept 5: commit([story done + estimate, next story to estimate active, round + 1])
  end
```

## Countdown and time up

```mermaid
sequenceDiagram
  actor Alex as Alex (moderator)
  actor Maya
  participant Store as Firestore
  Note over Alex,Maya: deadline = roundStartedAt + timerSeconds, ticked once a second per tab
  Maya-->>Maya: 20 s left: warning toast
  Maya-->>Maya: 00:00 with lockOnTimeUp: time's up toast, deck disabled
  Maya->>Store: late vote
  Store-->>Maya: denied (rules: beforeTimeUp, 2 s grace)
  Alex->>Store: Reset timer: room.roundStartedAt = server time (or a longer timerSeconds)
  Store-->>Maya: countdown restarts, voting open
```

## Forget a room

```mermaid
sequenceDiagram
  actor Alex as Alex (moderator)
  actor Maya
  participant Store as Firestore
  participant Fn as Firebase functions
  Maya->>Store: Forget: delete participants/{maya}
  Store->>Fn: eraseLeaversVotes
  Fn->>Store: query votes where roomId and uid are hers, delete those cast before any rejoin
  Alex->>Store: Forget: delete rooms/{roomId} + set deletedRooms/{roomId} (one batch, the moderator only)
  Store-->>Maya: room is gone ("This room doesn't exist")
  Store->>Fn: eraseDeletedRoom
  Fn->>Store: delete roomCodes/{code}, everything under the room, then deletedRooms/{roomId}
  Note over Store: until then the rules refuse creating rooms/{roomId} again (ADR-0016)
  Note over Fn,Store: daily: deleteInactiveData does the same to rooms unused for 12 months
```

## The daily pause

```mermaid
sequenceDiagram
  participant Sched as Cloud Scheduler (every 5 min)
  participant Fn as watchUsage
  participant State as system/usageWatch
  participant Mon as Cloud Monitoring
  participant Rules as Firebase Rules API
  participant Owner
  Sched->>Fn: run
  Fn->>State: read (paused? owner's command?)
  Fn->>Mon: today's reads, writes, deletes, requests since midnight Pacific
  Mon-->>Fn: units (on failure: ERROR log, decide on the state alone)
  alt units ≥ 750,000 or command "pause"
    Fn->>Rules: live ruleset
    Fn->>State: save its name, pausedOn = today
    Fn->>Rules: release deny-all rules
    Fn->>Owner: ERROR log, emailed by the log alert
  else a new day, or command "open"
    Fn->>Rules: release the saved ruleset
    Fn->>State: clear (liftedOn = today when lifted by hand)
  end
```
