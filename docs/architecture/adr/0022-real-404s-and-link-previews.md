# ADR-0022: Real 404s, per-page robots tags and link previews

- **Status:** Accepted
- **Date:** 2026-12-17
- **Version:** 1.16.2

## Context

The QA pass on production (2026-12-17) found that any unknown address served the home page with
HTTP 200 (`navigationFallback` sent everything to `index.html`, and the router redirected `**` to
`/`), so search engines saw soft 404s. It also found no `og:` or `twitter:` tags, no canonical
link, and no `robots.txt` or `sitemap.xml`. Sharing a room link in Slack or Teams is the app's core
flow, and those links showed up with no preview.

Link unfurlers read the HTML as served and run no script. Room pages are private and must stay out
of search results, but their links must still unfurl.

## Decision

- **The server knows the app's routes.** `staticwebapp.config.json` drops `navigationFallback`,
  rewrites `/rooms`, `/terms`, `/privacy` and `/r/*` to `/index.html`, and answers anything else
  with `/index.html` and status 404 (`responseOverrides`). The router's `**` shows a new
  `NotFoundPage` instead of redirecting home.
- **Static preview tags in `index.html`**: `og:*` with absolute `https://www.planningpoker.in`
  URLs, a 1200×630 `og-image.png`, and `twitter:card` set to `summary_large_image`. Every page shares
  them, including room links.
- **Per-page head from the router.** `PageHeadService` replaces Angular's `TitleStrategy`: besides
  the title, it adds a canonical link on routes whose `data` is `{ indexed: true }` (home, terms,
  privacy) and `<meta name="robots" content="noindex">` on every other route. The router calls it on
  each navigation, so no subscription is needed.
- **Rooms stay crawlable but unlisted.** `robots.txt` allows everything (so unfurlers aren't
  blocked) and names the sitemap. `/r/*` and `/rooms` send `X-Robots-Tag: noindex` from the server.

## Consequences

- Unknown addresses answer 404 with a helpful page; unknown *rooms* still answer 200 and show "This
  room doesn't exist", because the server can't know which room ids exist.
- **A new top-level route needs a matching rewrite** in `staticwebapp.config.json`. If one is
  missed, the page still works (the 404 override serves the same `index.html`) but answers 404, so
  it fails safe. `docs/architecture/deployment.md` says so.
- A missing hashed chunk now gets `index.html` with a 404 instead of a bare 404. Either way the
  module fails to load.
- The preview's title and description are the same for every link. Room-specific previews would
  need server-side rendering or an edge function, which is out of scope.
- The routing change only takes effect on Azure. Check it on the pull request's staging site:
  `curl -sI <staging>/nope` should answer 404, and `curl -sI <staging>/r/x` should answer 200 with
  `X-Robots-Tag`.
