# 03 · Construction — QA report fixes

## Increments

1. Create failure: `createError` state, `createRefused` message, the alert in the hero form and the
   closing band, and a "Try again" label. The toast is dropped for this case.
2. Warm-up: `IAuthService.prepare()`, called once by the landing view model on the first tick of
   the terms box. It isn't called before then, because the visitor hasn't agreed to anything yet.
3. Estimates: `notNegative` in the settle field and the same check in `validStory`, plus a rules
   test. The settle card gets `data-size` short / medium / long.
4. Copy and small fixes: "8-character code", a plain Close button, the seat's screen-reader text
   (", Hosting, Watching"), 24 px checkboxes, the comparison table fits a phone, and the create
   button keeps the name on one line.
5. Phone header: the code sits under the name, the theme moves into the ⋯ menu, and the timer is
   tighter below 360 px.
6. Story filter: adding a story while on Done switches to To do.
7. Not found and page head: `NotFoundPage`, `PageHeadService`, routes marked `indexed`, Static
   Web Apps rewrites plus the 404 override, og/twitter tags, `og-image.png`, `robots.txt` and
   `sitemap.xml`.

## Decisions & deviations from design

- **No App Check-specific message.** Firestore answers `permission-denied` for an App Check refusal
  and for a rules refusal (the daily pause) alike, so the message names both likely causes.
- **No favicon change.** The finding was a false positive (`<base href="/">`).
- **The name in "Create room as …" stays the first name.** That's by design; only the wrapping
  was fixed.
- **The theme entry is in the ⋯ menu on every screen size**, so phones can reach it. Wide screens
  also keep the button.
- **`og-image.png`** was rendered from an HTML card in the app's own fonts and colours, at
  1200×630, with Playwright.
- **Rooms are not disallowed in `robots.txt`**: chat unfurlers must be able to fetch them. They're
  kept out of search with `X-Robots-Tag: noindex` instead.
