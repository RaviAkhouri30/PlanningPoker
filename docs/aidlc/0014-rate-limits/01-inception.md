# 01 · Inception — Rate limits

## Problem / goal

The project moved to the Blaze plan on 2026-12-15, so use beyond Firestore's free daily quota is now
billed instead of refused. Browsers talk to Firestore directly (ADR-0006), and nothing counts their
requests: App Check (ADR-0012) keeps scripts out, but not a person or a modified browser that passes
it. Google's spend caps cover Cloud Run and the functions, not Firestore.

Goal: no single guest can create unbounded data, and Firestore stops by itself, without losing
anything, before it can use up the owner's ₹1000 a month.

## User stories

1. As the owner, when a day's Firestore use passes a limit I set, the app pauses until the next day,
   and I get an email. Nothing is deleted.
2. As the owner, I can lift the pause early.
3. As a visitor during a pause, I see that PlanningPoker is paused for today and that my rooms are
   safe, not an endless loading screen.
4. As the owner, one guest can't create rooms, stories or seats without limit.
5. As a normal team, I never notice any of this.

## Proposed limits (to approve)

| What                      | Limit                                         | Enforced by                            |
| ------------------------- | --------------------------------------------- | -------------------------------------- |
| New rooms per guest       | 1 every 30 seconds, 20 a day                  | `firestore.rules`                      |
| Presence updates per seat | 1 every 20 seconds (app: 60)                  | `firestore.rules`                      |
| People in a room          | 50                                            | `firestore.rules`                      |
| Stories in a room         | 200                                           | `firestore.rules`                      |
| Firestore use, whole app  | 750,000 units a day, then a pause (see below) | A scheduled function closing the rules |

The daily limit was proposed as 1,000,000 reads. It became 750,000 weighted units (reads ×1, writes
×4, deletes ×1, API requests ×1), because writes cost about three times a read and reads made by
rules aren't in the read count. That is about ₹25 a day once the free quota is used up, so a month
stays under ₹1000 ([ADR-0015](../../architecture/adr/0015-usage-limits.md)).

## Acceptance criteria

- Each limit has an allow and a deny test in `tests/rules`, and normal play passes `e2e:firebase`.
- Passing the daily limit closes the rules and emails the owner; the next day opens them again.
- The pause only refuses requests: it deletes nothing.
- A paused or refused action shows a clear message.

## Units of work

1. Per-guest and per-room limits in the rules, with the writes that support them.
2. The daily pause: reading usage, closing and reopening the rules, the email, lifting it early.
3. The messages in the app.

## Risks & open questions

- Rules can't count reads, and a guest can get a new anonymous account. The per-guest limits slow
  abuse; only the daily pause bounds the bill.
- The pause is not instant: usage figures arrive minutes late, so a burst can overshoot.
- A pause stops every room, so the daily limit must sit well above real use.
- The function that closes the rules needs permission to change them: a design decision (ADR).
- Firestore's price in Mumbai must be confirmed before the daily limit is final.
- Counters add a write to some actions, which the design has to keep small.

## Out of scope

- Turning billing off automatically: it stops everything, and Google warns that resources may be
  lost.
- A server of our own in front of Firestore.

**Approval:** approved by the owner on 2026-12-15 (up to ₹1000, about 11 USD, a month).
