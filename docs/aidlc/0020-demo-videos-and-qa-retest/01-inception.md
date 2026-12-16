# 01 · Inception — Demo videos and QA re-test

## Problem / goal

1. Play the owner's two YouTube demos (the tour `BEigPMPvfuw` and the Short `TP5QrQOEg8U`) on the
   landing page, keeping the page fast and private.
2. Fix what the QA re-test of 1.16.2 (2026-12-17) still found open. The report is kept outside the
   repository.

| #   | Re-test finding                                                                                | Decision                                                                                                                |
| --- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 2   | A wrong code (`ZZZZ-0000`) said "usage limit"                                                  | Codes with characters no code uses get "No room has that code" without a look-up; a refusal names VPN, blocker or limit |
| 3   | A closed tab's seat stayed "here" for 60 s+; the join page said "Live now" after everyone left | A best-effort `leftAt` mark (ADR-0023); the join page counts online seats only                                          |
| 4   | The estimate field accepts typing "-"                                                          | Flag the minus as soon as it's typed                                                                                    |
| 7   | No canonical link in the served HTML                                                           | A static canonical link in `index.html`                                                                                 |
| 9   | Anonymous sign-up works without App Check                                                      | Console setting: the owner turns on enforcement for Authentication                                                      |
| 10  | Seat labels read "Mira , Ready"                                                                | One hidden spoken label per seat                                                                                        |
| 1   | The create error is announced twice                                                            | Only the form that was used shows it                                                                                    |
| —   | "Nothing here yet." after the last story is settled                                            | "All stories estimated."                                                                                                |

## User stories

- As a visitor, I can watch the tour or the Short on the landing page without leaving it.
  - **AC:** before play, the page sends no request to YouTube; pressing play starts the video
    inline; the section passes axe; it works on desktop, tablet and phone.
- As a player, I see who is really there.
  - **AC:** a seat whose tab closed shows as away within seconds; the join page says "Live now"
    only while someone is online.

## Risks

- `pagehide` writes from a closing tab may not land: the 150 s heartbeat window stays as fallback.
- YouTube's player is outside our CSP and Lighthouse control once played: it loads only on demand.
