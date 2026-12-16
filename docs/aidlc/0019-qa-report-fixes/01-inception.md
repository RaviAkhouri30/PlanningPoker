# 01 · Inception — QA report fixes

## Problem / goal

An exploratory and accessibility QA pass on production (www.planningpoker.in, 1.16.1, 2026-12-17,
one host, desktop and mobile) reported nine findings. The report itself is kept outside the
repository. Each finding was checked against the code before any fix:

| #   | Finding (report severity)                                                    | Checked                                                                                          | Decision                                                                                 |
| --- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| 1   | Room creation "fails silently" when App Check refuses the browser (High)     | Partly wrong: a toast showed, but it faded after 2.4 s, and a refusal said "today's usage limit" | Keep the reason by the button, name the likely causes, offer "Try again"                 |
| 2   | Story list opens on Done, so new stories seem to vanish (High)               | Not reproduced: the default is To do, and the pills follow the state                             | Add a guard: adding a story on Done switches to To do                                    |
| 3   | "Other value" accepts negative estimates; the settle card overflows (Medium) | Confirmed                                                                                        | Refuse a leading minus in the field and in `firestore.rules`; size the card to fit       |
| 4   | "six-character code" copy, codes have 8 (Low)                                | Confirmed                                                                                        | Fix the copy                                                                             |
| 5   | Favicon 404 on room pages (Low)                                              | Wrong: `<base href="/">` resolves it                                                             | No change                                                                                |
| 6   | No link preview or SEO metadata (Low)                                        | Confirmed                                                                                        | og/twitter tags, image, canonical, robots.txt, sitemap.xml                               |
| 7   | Unknown URLs answer 200 with the home page (Low)                             | Confirmed                                                                                        | A real 404 and a "Page not found" page (ADR-0022)                                        |
| 8   | Anonymous sign-up isn't covered by App Check (Low)                           | Code side is covered: `deleteInactiveGuests` already deletes stale guests                        | Enforcement for Auth is a console switch for the owner                                   |
| 9   | Smaller UX and a11y notes (Low)                                              | Confirmed, except the name shortening, which is on purpose                                       | Close button, seat text, mobile header, 24 px boxes, table width, button wrap, slow open |

## User stories

1. As a host whose browser fails the security check, I see why creating failed and what to try.
2. As a moderator, I can't settle a story on a negative estimate, and a long one never overflows.
3. As a host on a phone, I can see the room code without opening Invite.
4. As someone pasting a room link in chat, the link shows a preview.
5. As a visitor with a wrong link, I'm told the page doesn't exist.
6. As a screen-reader user, I hear who hosts the room.

## Acceptance criteria

- A failed create shows its reason as an alert by the button until the next try, and the button
  says "Try again". A refused create mentions VPNs, blockers and the usage limit.
- `-1`, `−5` and ` -1` are refused by the field and by the rules; `0`, `13`, `XL` and `?` are kept.
- An 8-character estimate fits the settle card.
- The phone header shows the room code in full at 320, 375 and 414 px.
- `/this-page-does-not-exist` shows "Page not found", is `noindex`, and answers 404 on Azure.
- `index.html` carries og/twitter tags with absolute URLs; `robots.txt` and `sitemap.xml` exist.

## Units of work

Landing (create error, retry, warm-up, button, checkboxes, table), room (estimate, settle card,
seat text, header, Close button, story filter), not-found page and page head, Static Web Apps
routing, rules and tests, docs.

## Risks & open questions

- The routing change can only be tested on Azure (staging site of the pull request).
- Stories already saved with a negative estimate can't be edited until they're re-estimated (the
  rules now refuse the stored value). Only the QA room is known to have one.
- The "≈10 s to open" was measured in an automated browser, where App Check attestation fails and
  retries. Real-user timing should be checked after release.
