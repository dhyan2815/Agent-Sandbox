# Agent Workbench site: Next.js on Vercel

## Why
The GitHub Pages site is laggy and taps respond late, mostly on interaction. Move to a proper stack on Vercel that can keep growing.

## Goals
- Taps and navigation respond at once, on phone and laptop.
- The first load sends only the card list; an item's content loads when it is opened.
- The PIN is checked on the server. No content reaches a browser without it.

## Non-goals
- New features, a CMS, a database, user accounts.
- Hiding the content from GitHub. The repo appears public, so the PIN protects the site only.

## Anti-goals
- A rebuild that looks like a generic template, or that is still slow to tap.

## Approaches
| Approach | Trade-off |
|---|---|
| Fix the current page | Smallest job; stays a hand-written page with one data blob |
| **Next.js on Vercel (chosen)** | UI rewrite; gives a page per item, on-demand content, a server PIN check |
| Astro on Vercel | Little JavaScript, but the interactive parts need React added back |

## Design
- **Stack:** Next.js (App Router), TypeScript, CSS taken from `src/page.html`. No UI or animation library.
- **Place:** `site-next/`, with Vercel's root directory set to it. `site/` and GitHub Pages stay live until the new site is accepted, then both are removed along with `pages.yml`.
- **Content:** read from the repo at build time, reusing the collection rules in `build.mjs` (same kinds, `HIDE` list and size limits). Everything is statically generated. A push to `main` rebuilds it.
- **Dates:** set `VERCEL_DEEP_CLONE=true`, so `git log` dates are right.
- **Routes:** `/` for the wall, `/i/[...path]` for an item. Old `#path` links are not kept.
- **PIN:** `SITE_PIN` and `SITE_SECRET` are Vercel environment variables. A correct PIN sets a signed, HttpOnly cookie. The proxy (middleware) blocks every page and data request without it. A Vercel Firewall rule rate-limits PIN attempts, because four digits are easy to guess.
- **Kept:** search (names, descriptions, contents), kind and skill-group filters, wall and list views, New badge, card previews, item viewer with file tree, copy, download, pan and zoom, mermaid and Excalidraw rendering, light and dark themes.
- **Changed (my call):** full-page view transitions, hover sand figures and the card fly-in are dropped. Motion is short CSS transitions on `transform` and `opacity` only.
- **Dropped (my call):** the pebble pit. It can return later as a lazy-loaded component.
- **Search (my call):** a text index fetched on first use of the search box, so the first load stays small.

## Done when
- A request without the cookie gets no content.
- The first load of `/` transfers under 300 KB.
- Opening an item on a phone shows a response within 100 ms.
- The item count matches the current build.
- One check script covers the PIN gate and the item count.

## Left to the builder
Component split, markdown library, how the content step is wired into the build.
