# ADR-0015: Usage limits and a daily pause

- **Status:** Accepted (not deployed yet)
- **Date:** 2026-12-15
- **Version:** 1.14.0

## Context

The project moved to the Blaze plan on 2026-12-15, so Firestore use past the free daily quota is
now billed instead of refused. Browsers talk to Firestore directly (ADR-0006). App Check
(ADR-0012) keeps scripts out, but not a person with a modified browser who passes it. A new
anonymous account costs nothing, so per-person limits can be dodged. Google's spend caps cover
Cloud Run and the functions, not Firestore. The owner accepts spending up to ₹1000 (about 11 USD)
a month.

Firestore rules see one request at a time. They can't count reads, and they can't count anything
across requests unless a document stores the count.

## Decision

**Two layers.** Rules limit what one guest or one room can create. A scheduled function caps the
whole project's daily use, which is the only thing that bounds the bill.

**1. Limits in `firestore.rules`** (numbers in `usage-limits.constants.ts`, the same in the rules):

| What                | Limit                  | Stored in                                                              |
| ------------------- | ---------------------- | ---------------------------------------------------------------------- |
| New rooms per guest | 1 every 30 s, 20 a day | `guests/{uid}`: `rooms`, `windowStartedAt`, `lastRoomAt`, `lastRoomId` |
| People in a room    | 50                     | `rooms/{id}/counters/people`                                           |
| Stories in a room   | 200                    | `rooms/{id}/counters/stories`                                          |
| Presence per seat   | 1 update every 20 s    | the seat's `lastSeenAt` (the app sends one a minute)                   |

A counter changes by exactly ±1 in the **same batch** as the seat or story it counts. The batch
also writes `last` (that seat's or story's id) and `at` (the request time). The seat or story rule
checks with `getAfter` that the counter names it and was written now, so a counter can't be moved
without the document it counts, or the other way round. A counter that doesn't exist yet starts at
1, so rooms made before 1.14.0 start counting at their next change. Their count is then low by the
people and stories they already had. That can only let a few extra in, never shut anyone out.

The room's creation batch writes `guests/{uid}`, and the room rule checks that it names the new
room and was written now. The app checks the same limits first, to show a clear message without a
refused write. When the device's clock is behind, it leaves the decision to the rules.

**2. A daily pause** (`watchUsage`, every 5 minutes, in `functions/`):

- Reads today's Firestore use from Cloud Monitoring, from midnight Pacific (Firestore's day and
  free quota): reads ×1, writes ×4, deletes ×1, API requests ×1. The request count covers the reads
  made by rules, which the read count leaves out and which are billed even when refused.
- At **750,000 units** it saves the live ruleset's name in `system/usageWatch` and releases rules
  that refuse everything (`paused-rules.ts`). It logs at ERROR, which the owner's log alert emails.
- On the next Pacific day it releases the saved ruleset again. Nothing is deleted. Admin access
  (the functions, the console) ignores rules, so the clean-up keeps working.
- The owner can type `open` or `pause` in `system/usageWatch.command` in the Firebase console.
  `open` lifts the pause until the end of the day. `pause` pauses now.
- **Fail open:** if usage can't be read, it logs at ERROR and decides on the saved state alone.
- A rules deploy during a pause (CI on a push to `main`) reopens the app. The next check pauses it
  again and keeps the new rules as the ones to bring back.

750,000 units a day is about ₹25 at Mumbai's prices, once the free quota is used up. So even a
month of paused days stays under ₹1000, with room for reCAPTCHA and late figures. Real use is far
below it: an hour with ten people is about 15,000 units.

The app shows "PlanningPoker is paused for today" with a note that rooms are safe. It shows this
whenever the rules refuse to load a room (`StoreError` with `StoreErrorKind.Denied`). A refused
action shows a toast instead.

## Alternatives

- **Turning billing off automatically** (a Pub/Sub budget function). It stops everything, and
  Google warns that resources can be lost. Rejected.
- **A server of our own in front of Firestore.** It could count reads, but it would replace the
  real-time design (ADR-0006) and cost more than it saves.
- **Firestore's own per-user limits.** There aren't any.
- **Counting in the client only.** A modified browser skips it.
- **Disabling the Firestore API.** That takes the site down harder and needs more permissions to
  undo.

## Consequences

- The pause is not instant. Monitoring figures arrive up to 4 minutes late, checks run every 5
  minutes, and new rules take up to a minute to apply. A burst can overshoot by roughly 10 minutes
  of its own use.
- A pause stops every room, for everyone, until midnight Pacific (13:30 or 12:30 in India),
  unless the owner lifts it.
- 1.14.1 adds a monthly cap on top of the daily one (ADR-0016): past it, the pause lasts until the
  next month.
- Joining, leaving and adding or deleting a story each write one more document (the counter).
  Creating a room writes two more (the counter and `guests/{uid}`).
- Open tabs from before the deploy send writes without counters, which the new rules refuse. They
  work again after a reload.
- `guests/{uid}` is kept for 2 days after the guest's last new room (`deleteInactiveData`). The
  privacy policy says so.
- `watchUsage` runs as the default compute service account, which needs **Firebase Rules Admin**
  and **Monitoring Viewer**. The default Editor role includes both. If the project removed it, grant
  them.
- Creating a room now reads `guests/{uid}` first: one more read.
