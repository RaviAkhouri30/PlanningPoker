# ADR-0014: Deleting data with Firebase functions

- **Status:** Accepted (committed, not deployed yet)
- **Date:** 2026-12-14
- **Version:** 1.13.0

## Context

Nothing could be deleted: "Forget" only cleared the browser's list, the rules refused deleting a
room, and data was kept forever. Privacy law (GDPR articles 5 and 17, India's DPDP Act) expects both
deletion on request and an end date. The owner asked that Forget delete the room permanently, and
that rooms unused for 12 months go too.

Firestore has no cascade: deleting `rooms/{id}` leaves its people, stories, rounds and votes. A
client can't clean them up either, because the rules hide unrevealed votes even from the moderator.
Something must also run on a schedule.

## Decision

**Who deletes what.** Only a room's moderator deletes it, and it goes for everyone. Anyone else who
forgets a room gives up their seat and votes; the room stays. Otherwise any player could delete the
team's room.

**The client deletes one document; a function does the rest.** Three Firebase functions, in
`functions/`, region `asia-south1` (Mumbai):

| Function             | Runs when                          | Does                                                             |
| -------------------- | ---------------------------------- | ---------------------------------------------------------------- |
| `eraseDeletedRoom`   | `rooms/{id}` is deleted            | Erases everything under it, and its join code                    |
| `eraseLeaversVotes`  | `participants/{uid}` is deleted    | Erases that person's votes in every round                        |
| `deleteInactiveData` | Every day at 03:00, India time     | Deletes rooms and guest accounts unused for 12 months            |

A room is in use when a round starts or someone is present in it (`roundStartedAt`, `lastSeenAt`), so
no new field or migration is needed. The two triggers retry on failure and are safe to run twice.

## Alternatives

- **Azure.** The managed functions of Azure Static Web Apps only answer HTTP requests, so they can't
  run on a schedule. A separate Azure Function App could, but would need a Firebase service-account
  key stored in Azure: a secret with full access to the database. Firebase functions need no key.
- **Firestore TTL.** Deletes single documents by a date field, without what is under them. Every
  document would need a date, moved forward on each visit.
- **A scheduled GitHub Action.** Also needs a service-account key, and can't react to a delete.
- **Deleting everything from the client.** Needs wider rules, and stops half way if the tab closes.

## Consequences

- Needs the Blaze plan (reCAPTCHA Enterprise already needs billing). One scheduled job and this
  traffic should fit the free allowances.
- A second deployable, `npm run deploy:functions`, by hand. CI deploys the rules on every push to
  `main` (ADR-0013), so **deploy the functions before pushing**, or a deleted room leaves its
  contents behind.
- At most 5 copies of each function run at once (`MAX_INSTANCES`), which bounds their cost.
- The region must match the database's location, or the triggers can't be deployed.
- `functions/` is a Node entry point like `api/`: it returns Promises to the runtime in one place.
