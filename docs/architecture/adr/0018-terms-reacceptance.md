# ADR-0018: Terms on every new room, and a dialog when they change

- **Status:** Accepted
- **Date:** 2026-12-16
- **Version:** 1.15.0

## Context

Since 1.13.0, `TermsService` has stored in the browser which version of the terms (`TERMS_VERSION`)
the guest accepted. Each place that signs a guest in (the create form, the code form and the join
page) asked once per browser and version. After that, the box disappeared.

Three things came up in a usability pass:

1. The owner wants each new room created with a fresh, explicit acceptance. Once per version is
   enough in law, but the owner prefers the box on every create form.
2. Guests who used PlanningPoker before 1.13.0 have rooms saved in their browser and no accepted
   version. Guests who accepted an older version are in the same position after a change. The
   room guard sent both kinds of guest to the join page's terms step. The step's copy ("You're
   invited to a planning room") was wrong for them, and it wasn't the dialog the owner asked for.
3. A missed box was hard to see. Its message used the accent colour, sat under a long form and
   could be off-screen on a phone.

## Decision

1. **The create form always shows the box, unticked**, on the hero and the closing band. Creating a
   room needs it ticked every time. The code form and the join page still ask only when this
   browser hasn't accepted the current version, because joining a room isn't creating one.
2. **A blocking dialog for returning guests.** `TermsService.outdated` is true when the browser
   accepted an older version. `roomMemberGuard` lets a guest past the join page in two cases: when
   `outdated` is true, or when the room is in their saved rooms (a room from before the terms).
   The seat check is unchanged. On the room page, `TermsUpdateDialogComponent` then shows while
   the current version isn't accepted. It has a tick box, "Accept and continue" and "Leave".
   Escape doesn't close it. "Leave" goes to My rooms, which works without accepting, so a guest
   who declines can still back up, leave or delete their rooms there (GDPR Article 17). The words
   differ between "We've updated our terms" (an older version) and "Please accept our terms" (rooms
   from before the terms).
3. **Newcomers are unchanged.** Someone with no accepted version and no saved room still gets the
   join page's terms step, so nothing signs them in, and neither Firebase nor reCAPTCHA loads,
   before they accept. The join step now says "We've updated our terms" when `outdated` is true.
4. **When to change `TERMS_VERSION`.** Only when the terms change materially, or when a privacy
   change needs agreement again. A privacy policy change that only informs (a new processor
   listed, clearer wording) changes `PRIVACY_UPDATED` and needs no new acceptance. The legal
   basis is the contract and legitimate interest, not consent.
5. **Errors are visible.** Form errors use the danger colour with an icon. A missed terms box turns
   the whole box red, raises an error toast and moves the focus to the box (`appFocusInvalid`
   focuses the form's first invalid control on submit).

## Consequences

- A returning guest's room listeners start behind the modal dialog before they accept. That is the
  same data they could read before the change. A newcomer still reads nothing before accepting.
- Acceptance stays per browser. A guest who switches browsers is asked again. There is still no
  server-side record of who accepted which version. Keeping one, for example on `guests/{uid}`,
  would need rules changes and a privacy policy entry. It is a separate decision.
- Asking on every create adds one click for repeat organisers. The owner accepted that.

## Alternatives

- **Keep the redirect to the join page for everyone.** Rejected: the copy was wrong for returning
  guests, and the owner asked for a dialog.
- **A dismissible banner.** Rejected: the owner wants acceptance before rooms are used.
- **Record acceptance in Firestore.** Deferred; see Consequences.
