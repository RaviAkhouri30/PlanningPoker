# 01 · Inception — UX polish and terms re-acceptance

## Problem / goal

The owner reported three problems, and a walkthrough of the app on desktop, tablet and mobile
(Fake backend) found more:

| #   | Problem                                                                                                                       | Source                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1   | A missed terms box shows a small accent-purple message: hard to notice, and off-screen on a phone                             | Owner                              |
| 2   | Nothing tells the user why "Create room" did nothing                                                                          | Owner                              |
| 3   | "Or settle on another value" plus "Set estimate" looks weak next to "Accept"                                                  | Owner                              |
| 4   | The terms box disappears after the first room; the owner wants it on every new room                                           | Owner                              |
| 5   | Guests whose rooms predate the terms, or who accepted an older version, need a dialog to accept the current one               | Owner                              |
| 6   | Every form error (`.field-error`) uses the accent colour, not a danger colour                                                 | Walkthrough                        |
| 7   | Results read "1 votes"                                                                                                        | Walkthrough                        |
| 8   | A facilitator alone in a room sees "0 / 0 · Waiting for votes · Cards flip automatically", with no hint to invite the players | Walkthrough                        |
| 9   | The room header wraps onto three rows on a phone                                                                              | Walkthrough                        |
| 10  | The results panel is wider than the table on a phone, so the estimate field touches the card's edge                           | Walkthrough (found while fixing 3) |

## User stories

- As an organiser, when I miss the terms box I see clearly what's wrong, and where.
- As an organiser, I accept the terms for every room I create.
- As a moderator, I can type an agreed estimate in a control that looks like part of the results.
- As a returning guest, I'm asked to accept changed terms before I use my rooms, and I can decline.
- As a facilitator alone in a new room, I'm told to invite the team.

## Acceptance criteria

1. Create without the box: the box turns red with an icon and a message, an error toast appears,
   and the focus moves to the box. No sign-in, no room.
2. The create form's box is unticked on every visit, even after an earlier acceptance.
3. The code form doesn't ask again when this browser accepted the current version.
4. Form errors are red (`danger-text`, 4.5:1 or more on both themes) with an icon.
5. "Set estimate" is one field and button with a shared border and a hint. It turns red on error
   and fits the table on a phone.
6. In a room, a guest who accepted an older version sees "We've updated our terms". A guest whose
   room predates the terms sees "Please accept our terms". Escape doesn't close the dialog.
   Accepting needs the tick. "Leave" goes to My rooms. A newcomer still gets the join page first.
7. "1 vote", "2 votes".
8. With no players, the moderator sees "No players yet" and an "Invite your team" button, and
   others see "Waiting for the players to join".
9. On a phone, "Add story" and "My rooms" in the room header are icons with accessible names.

## Units of work

1. Error styling and the terms box (global `.field-error`, `terms-check`, closing band).
2. Landing: the box on every create, the toast, `appFocusInvalid`.
3. Custom estimate input group; results panel host width.
4. `TermsService.outdated`, guard, `TermsUpdateDialogComponent` and its view model, join copy.
5. Poker table "no players"; vote plural; compact room header.
6. Specs, e2e, docs, release 1.15.0.

## Risks & open questions

- Letting a returning guest's room load behind the dialog starts listeners before they accept.
  Accepted in ADR-0018: it's the data they could already read.
- Acceptance is per browser, not recorded on the server. Recording it is a separate decision
  (ADR-0018, Consequences).
