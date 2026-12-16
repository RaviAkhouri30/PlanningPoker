# Component tree

```mermaid
flowchart TB
  app["App: router outlet + site-footer + toasts + pending-room"]
  app -. "while the router checks a seat" .-> pr["pending-room: room-skeleton over the page"]
  app --> landing["/ LandingPage"]
  app --> join["/r/:roomId/join JoinPage"]
  app --> room["/r/:roomId RoomPage (roomMemberGuard)"]
  app --> terms["/terms TermsPage"]
  app --> privacy["/privacy PrivacyPage"]
  terms & privacy --> ltoc["legal-toc: sticky contents (desktop)"]
  app --> mine["/rooms MyRoomsPage (returningGuestGuard on /)"]
  mine --> bdn["browser-data-notice: one line + Back up all as CSV"] & srl["saved-room-list: cards, Open + ⋮ app-menu (CSV, Forget), Start a new room"]
  srl -. "Forget: asks first" .-> frd["forget-room-dialog: delete for everyone, or leave"]
  frd --> hb["hold-button (shared): fires once held until it fills"]

  landing --> lh[landing-header] & hf[hero-form] & hs[hero-stage] & hiw[how-it-works]
  hs --> hseat["hero-seat: avatar, name, card turning over (host: puck)"] & hfl[hero-floats: demo join toasts]
  landing --> fg[feature-grid] & ga[guest-account] & faq[faq-list] & cta[closing-cta] & lf[landing-footer]

  hf -. "while creating" .-> cs["create-steps: sign in, set up, open"]
  room -. "while loading" .-> rsk["room-skeleton (shared)"]
  join -. "while loading" .-> jsk["join-skeleton: preview and form in place"]
  join --> jt["join-terms: first, until accepted; says when they changed"] & rp[room-preview] & gjf[guest-join-form]
  hf & cta & jt --> tc["terms-check: accept the terms (red box when missed)"]
  room --> tud["terms-update-dialog: returning guest, terms changed (ADR-0018)"]
  tud --> tc

  room --> rh["room-header: code, presence, timer ring, Room settings, Invite, ⋯ menu"]
  room --> rb["round-bar: story, Story n of m · Round r, Vote / Reveal / Settle"]
  room --> rt["room-table: fixed white table, two rows of seats, the mat (ADR-0019)"]
  rt --> ts["table-seat: avatar ring, name, state"] --> sc["seat-card: thinking, back, face"]
  rt -. "projects into the mat, by phase" .-> tw["table-welcome: link to share, Start voting, Add a story"]
  rt -.-> rs["round-status: pot, progress ring, Reveal cards"]
  rt -.-> res["results-panel: stats, piles, verdict"]
  res --> se["settle-estimate: Other value, Accept, Vote again, quick picks"] & cb[confetti-burst]
  room --> cp["control-panel: your controls"]
  cp --> pick["card-picker: toolbar of cards"] & fn["facilitator-note: Vote too"] & rtl["round-tools: Clear votes, Reset timer, Skip, Stop"]
  room --> rail["room-rail: Stories | People, Add story or Invite"]
  rail --> sl["stories-list: To do / Done / All, CSV"] --> sr["story-row: Vote + ⋮ app-menu (edit, status, delete)"]
  rail --> pl["people-list: roles, votes after the flip"]
  room --> rset["room-settings: a sheet (deck, voting, timer)"] & id[invite-dialog]
  room --> asd["add-story-dialog (moderator)"] & esd["edit-story-dialog (moderator)"] & dsd["delete-story-dialog: asks first"]
  asd & esd --> scn["story-caution: nothing confidential"]
  room --> tour["room-tour: spotlight + step card in the inverse theme"]
  rh & rail & tw -. "Add story: opens" .-> asd
  rh -. "My rooms: switch rooms" .-> mine
```

Shared building blocks: `logo`, `icon`, `avatar` (an animal face, or initials for older seats),
`avatar-picker` (on the create and join forms), `toast`, `site-footer` (copyright, terms and privacy links),
`theme-toggle` (system, light, dark; the room picks the theme from its ⋯ menu instead), `menu` (a
WAI-ARIA menu button: actions, radio groups and separators as data, fixed to the viewport so a
scrolling rail can't clip it), `segmented` (tabs as a track or as pills), `sheet` (a side panel
dialog), `skeleton` (loading placeholders), `appModal` (opens a native `<dialog>` from state),
`appFocusInvalid` (on submit, focuses a form's first invalid control), `terms-update-dialog` (with
its own view model), and the style directives `appDelay`, `appWidthPercent`, `appBackground`,
`appRect` and `appPlace` (templates never bind styles directly).
