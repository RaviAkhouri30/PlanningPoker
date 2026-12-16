# 02 · Design — QA report fixes

## Component tree

One new page, `NotFoundPage`, for the router's `**` (see `docs/architecture/component-tree.md`). No
other new components: the fixes are inside `hero-form`, `closing-cta`, `settle-estimate`,
`settle-burst`, `table-seat`, `room-header`, `add-story-dialog` and `guest-account`.

## Class diagram

- `IAuthService` gains `prepare(): Observable<void>`: it loads the SDK and starts App Check ahead
  of sign-in, and it completes without erroring. `FirebaseAuthService` subscribes to its shared
  gateway, and `FakeAuthService` completes at once.
- `PageHeadService extends TitleStrategy` (shared/services), provided as the app's
  `TitleStrategy`. It reads `IPageData` (`{ indexed?: boolean }`) from the deepest route's `data`.
- `TextValidators.notNegative` joins the free-text validators.
- `ILandingState.createError: string | null`.

## Sequence diagram

"Create a room" in `docs/architecture/sequence-diagrams.md` now shows `prepare()` when the terms
box is ticked, and the failure branch that keeps the reason by the button.

## Data model and rules

No new fields. `validStory` also refuses an `estimate` matching `^\s*[-−].*$`.

## ADRs raised

ADR-0022: real 404s, per-page robots tags and link previews.
