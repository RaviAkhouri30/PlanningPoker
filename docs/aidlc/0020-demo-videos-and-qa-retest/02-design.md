# 02 · Design — Demo videos and QA re-test

## Components

```mermaid
flowchart TD
  landing[landing-page] --> wd["watch-demo: #watch, tour + Short"]
  wd --> ve["video-embed (shared): poster + play, then the iframe"]
  ve -. "after play" .-> yt["iframe[appYoutubeVideo]: youtube-nocookie, validated id"]
```

## Presence

```mermaid
sequenceDiagram
  participant Tab as Room tab (RoomPresence)
  participant FS as Firestore
  participant Other as Other players
  Tab->>FS: heartbeat lastSeenAt (60 s, while visible)
  Note over Tab: pagehide or navigation away
  Tab->>FS: leftAt = serverTimestamp() (best effort)
  FS-->>Other: seat shows away at once
  Note over Tab: reload or another tab opens the room
  FS-->>Tab: own seat has leftAt
  Tab->>FS: leftAt = null
```

- `Participant.leftAt: number | null`; `isOnline` = `leftAt === null` and `lastSeenAt` within 150 s.
- Rules: `leftAt` unchanged, `null`, or `request.time` at least 5 s after the previous stamp.
- `LandingState.createOrigin` (`Hero` | `Closing`) chooses which form shows `createError`.
- `isIssuableRoomCode(code)`: every character from `CODE_ALPHABET`.
