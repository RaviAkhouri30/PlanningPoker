# ADR-0023: Demo videos behind a poster, and a "left" mark on seats

- **Status:** Accepted
- **Date:** 2026-12-17
- **Version:** 1.17.0

## Context

The owner published two demo videos on YouTube (a 16:9 tour and a 9:16 Short) and wants them to
play on the landing page. A YouTube iframe loads about 1 MB of script and sets cookies as soon as
it is in the page. That would hurt the Lighthouse targets (Performance ≥ 95) and break the promise
in the privacy policy that the landing page sends nothing to third parties.

The QA re-test (2026-12-17) found that a seat stayed "here" for 150 s after its tab closed, the
length of the heartbeat window (ADR-0006). It also found that the join page counted every seat as
"live", so it said "Live now · 1 person" minutes after the host left.

## Decision

- **Click to load.** `VideoEmbedComponent` (shared) shows our own poster (`public/videos/*.webp`)
  and a play button. Only pressing play adds the iframe, on the privacy-enhanced origin
  `youtube-nocookie.com`, with `autoplay=1&playsinline=1&rel=0`. Until then, nothing goes to Google.
- **No sanitizer bypass.** `YoutubeVideoDirective` builds the address itself from a fixed origin,
  an id checked against `/^[\w-]{11}$/`, and fixed parameters. It sets the address through
  `Renderer2`, so no `bypassSecurityTrustResourceUrl` (or `eslint-disable`) is needed. An id that
  fails the check leaves the frame empty.
- **A best-effort `leftAt` on seats.** `RoomPresence` stamps `leftAt: serverTimestamp()` on
  `pagehide` (the `PAGE_HIDDEN` token) and when the app navigates away from the room. It clears the
  stamp once its own seat shows it again, for example after a reload or in another tab.
  `Participant.isOnline` needs `leftAt === null` as well as a recent `lastSeenAt`. The heartbeat
  window stays as the fallback, because a closing tab's write does not always land.
- **Rules:** `leftAt` may only be cleared (`null`) or set to `request.time`, at most once every 5
  seconds, and only on your own seat. It never counts as a change for the 1 s limit.
- **The join page counts only seats that are online**, and shows "Live now" only when there is at
  least one.

## Consequences

- The landing page stays free of third-party requests, which the e2e checks. Pressing play then
  loads YouTube under Google's policy, and the privacy policy says so.
- A tab that closes normally shows its seat as away within a second or two. A crash or a lost
  network still takes up to 150 s.
- One more seat field and one more write per visit. The 5 s spacing caps the write rate.
