# 03 · Construction — Demo videos and QA re-test

## Increments

1. Posters (`public/videos/*.webp`, taken from the owner's videos), `VideoShape`, `video.constants`,
   `YoutubeVideoDirective`, `VideoEmbedComponent`, `WatchDemoComponent` and a "Watch" link in the
   header. Privacy policy: a YouTube line.
2. Join by code: `isIssuableRoomCode`, and the `codeRefused` message.
3. Presence: `PAGE_HIDDEN` token, `markLeft`/`markBack`, `Participant.leftAt`, `RoomPresence`
   (heartbeat moved out of the room VM), rules and rules tests, join page `online`.
4. Seat spoken label, live minus flag, static canonical link, per-form create error, "All stories
   estimated.".
5. Specs for every new file; e2e `landing.e2e.ts` (posters plus axe, play, wrong code).

## Decision log

| Date       | Decision                                                    | Why                                                                               |
| ---------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 2026-12-17 | Poster first, iframe on press                               | No third-party request or cookie before play; Lighthouse                          |
| 2026-12-17 | `Renderer2` directive, not `bypassSecurityTrustResourceUrl` | Lint forbids the bypass; the address is built from constants and a validated id   |
| 2026-12-17 | `leftAt` mark plus the heartbeat kept                       | A closing tab's write is best effort                                              |
| 2026-12-17 | Reject impossible codes on the client                       | They can't exist, and the rules refuse their look-up, which read as "usage limit" |
