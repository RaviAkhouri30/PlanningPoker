# ADR-0019: The room as a table with a fixed geometry

- **Status:** Accepted
- **Date:** 2026-12-16
- **Version:** 1.16.0

## Context

Before 1.16.0 the room stacked four panels: a story header, a "poker table" stage whose size
followed its content, the card deck and the moderator's controls, with the players and the stories
in tables under them. The table grew and shrank as the round moved from voting to the results, so
everything under it jumped. The moderator's six settings sat in the page, and each story row had a
row of buttons plus a status menu that opened as an extra row.

The owner approved a redesign over seven rounds (AIDLC 0018). Two choices in it are architectural:
the table never changes size, and the room's chrome moved into shared menus and a sheet.

## Decision

1. **A fixed table.** `room-table` is 880 × 585 px on a desktop (511 px tall on a phone), with two
   rows of seats around a 640 × 283 px mat. The sizes are Sass tokens (`$table-width`,
   `$mat-height`…). What sits on the mat depends on `RoomView.phase()`: the welcome (Empty, Idle),
   the round status (Voting) or the results and the settle row (Revealed). Each must fit the mat;
   long text wraps or truncates inside it.
2. **Seats by rule.** `seatRows()` keeps you and the host in the bottom row, the host in its
   middle, fills five seats a row and shows the rest as "+N". A moderator who doesn't vote has a
   seat as the host, so the table is never empty for them.
3. **One shared menu.** `app-menu` is a WAI-ARIA menu button whose entries are data (actions,
   radio groups, separators). The story row (edit, status, delete), the header (Add story, My rooms,
   the tour, the theme) and later My rooms use it. Its popup is `position: fixed`, placed from the
   button by `appPlace`, so the scrolling rail can't clip it.
4. **Settings in a sheet.** `room-settings` opens from the header's gear in `app-sheet`, a side
   dialog (full width on a phone). The deck, voting and timer settings left the page.
5. **Stories and people in a rail.** `room-rail` switches between the stories and the people with
   `app-segmented`. It is sticky beside the table on wide screens and stacks below it under 1200 px.

## Consequences

- The page no longer moves during a round, and the results always land in the same place.
- Phone seats are a compact variant (32 px ring, 11 px name, 26 × 36 px card) that fits the 100 px
  row; a seat's content must stay within its row's height.
- A facilitating moderator alone at the table sees the invite, not Start voting: a round needs a
  player. The rail's "Vote" still starts one.
- E2E page objects open the sheet or a menu before using a setting or a story action.
