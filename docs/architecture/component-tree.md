# Component tree

```mermaid
flowchart TB
  app[App: router outlet + site-footer + toasts]
  app --> landing["/ LandingPage"]
  app --> join["/r/:roomId/join JoinPage"]
  app --> room["/r/:roomId RoomPage (roomMemberGuard)"]
  app --> terms["/terms TermsPage"]
  app --> privacy["/privacy PrivacyPage"]
  app --> mine["/rooms MyRoomsPage (returningGuestGuard on /)"]
  mine --> bdn[browser-data-notice] & srl["saved-room-list: Open, CSV, Forget"]
  srl -. "Forget: asks first" .-> frd["forget-room-dialog: delete for everyone, or leave"]

  landing --> lh[landing-header] & hf[hero-form] & hs[hero-stage] & hiw[how-it-works]
  hs --> hfl[hero-floats: demo join toasts]
  landing --> fg[feature-grid] & ga[guest-account] & faq[faq-list] & cta[closing-cta] & lf[landing-footer]

  join --> jt["join-terms: first, until accepted; says when they changed"] & rp[room-preview] & gjf[guest-join-form]
  hf & cta & jt --> tc["terms-check: accept the terms (red box when missed)"]
  room --> tud["terms-update-dialog: returning guest, terms changed (ADR-0018)"]
  tud --> tc

  room --> rh[room-header] & sh["story-header: Now estimating / Up next, Start or Stop voting"] & pt["poker-table: the light stage"]
  pt -. "projects, while voting" .-> cd[card-deck]
  room --> mc[moderator-controls] & pp[players-panel] & id[invite-dialog]
  room --> st["stories-table: under the cards; tabs, Add story, CSV"]
  st --> sa["story-actions: Vote, Edit, Delete, ⋮"] & ssm["story-status-menu: a row under the story"]
  room --> asd["add-story-dialog (moderator)"] & esd["edit-story-dialog (moderator)"] & dsd["delete-story-dialog: asks first"]
  asd & esd --> scn["story-caution: nothing confidential"]
  room --> tour["room-tour: spotlight + step card in the inverse theme"]
  rh & pt & st -. "Add story: opens" .-> asd
  rh -. "My rooms: switch rooms" .-> mine
  pt --> ts[table-seat: card coloured by band] & res[results-panel: band-coloured chart]
  res --> ce["custom-estimate: field and button in one group"]
  res --> cb[confetti-burst]
```

Shared building blocks: `logo`, `icon`, `avatar` (an animal face, or initials for older seats),
`avatar-picker` (on the create and join forms), `toast`, `site-footer` (copyright, terms and privacy links),
`theme-toggle` (in every page header: system, light, dark), `appModal` (opens a native `<dialog>`
from state, used by both room dialogs), `appFocusInvalid` (on submit, focuses a form's first
invalid control), `terms-update-dialog` (with its own view model), and the style directives
`appDelay`, `appWidthPercent` and `appBackground` (templates never bind styles directly).
