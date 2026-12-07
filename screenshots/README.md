# Screenshots — Award-Level Website Rebuild

Real captures, taken 2026-12-07 from the live delivered result page for
rebuild request #1 (the house site, plunderandriffle.com — the owner's own
site, no third-party data). The delivery page is the Space's result view:
before/after slider first, then the rebuild, then the verify record.

- `delivery-desktop-1280.png` — delivered review page, desktop viewport
  (1280×900): hero, verify score 92 / 100, finish gate 6 of 6 checks passed,
  7-day review page, before/after slider ("Your site today — captured from
  your live site" / "Your rebuild").
- `delivery-mobile-390.png` — same page, mobile viewport (390×844).
- `delivery-desktop-full.png` — full-page capture, desktop width
  (1280×~6000): slider, rebuild, verify record, finish-gate checklist, and
  the "Take it to your agent" handoff section with its downloadable package.

Source URL for all three: https://pr-temp.pages.dev/rebuild-3-plunder-riffle/
(status 200 at capture time; page expires Dec 14, 2026, 2:33 AM ET).

## What is NOT in this folder (honest gap)

No screenshots of the Space shell itself (home view, brief detail view)
were captured during this kit run — this run had no live browser access to
the Space, and the independent render inspection that verified the home
screen (id fdc266de, 2026-12-07: home 200, 0 console errors, 0 broken
assets, no overflow at 390px) preserved no image files. The shell's exact
UI is in `source/client/src/App.tsx` — the rebuild is matched against that
source, and the first-win run in BUILD-PROMPT re-verifies it live. See
README § Unverified.
