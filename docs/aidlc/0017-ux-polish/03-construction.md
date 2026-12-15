# 03 · Construction — UX polish and terms re-acceptance

## Increments

1. **Errors.** `.field-error` uses `danger-text`, semibold, with room for an icon. An invalid
   `.field` gets a red border. On the dark closing band, errors use `coral` (about 6:1).
2. **Terms box.** `terms-check` gets an `is-invalid` host class: a red border and wash, an alert
   icon, a 20 px box, and a short nudge that runs only without reduced motion.
3. **Landing.** The `terms` control starts `false` on every visit, and `asksTerms` is gone. A
   missed box raises `LANDING_MESSAGES.termsToast`. The code form skips the box when the current
   version is accepted.
4. **Focus.** `FocusInvalidDirective` (`form[appFocusInvalid]`) focuses the first `.ng-invalid`
   control on submit and scrolls it to the centre. jsdom has no `scrollIntoView`, so the call is
   guarded.
5. **Custom estimate.** The field and button form one group with a shared border and a
   focus-within ring. The button is accent-washed and turns accent-filled on hover. A hint line is
   replaced by the error when there is one. The results panel's host is `display: block;
width: 100%`, so a `%` width inside it can't widen the table.
6. **Terms dialog.** `TermsService.outdated`; `roomMemberGuard` lets outdated or saved-room guests
   through to the seat check (`mayEnter`); `TermsUpdateDialogComponent` and
   `TermsUpdateViewModel` (the dialog stays open on Escape, accepting needs the tick, "Leave" goes
   to My rooms); `JoinTermsComponent.updated` for the copy.
7. **Room.** The poker table has a no-players state with an `invite` output. Results say
   "1 vote" or "2 votes". The header's "Add story" and "My rooms" are icon-only below 620 px.

## Decisions & deviations from design

- The dialog lives on the room page only. Landing asks on every create, and the join page has
  its own step. My rooms stays open without acceptance, so a guest can always delete their data.
- The dialog has its own view model rather than adding to `RoomViewModel`, which is at its
  300-line limit.
- The dialog can't be tested end to end on the Fake backend, which loses the room on reload. It
  runs in `e2e:firebase` instead.
