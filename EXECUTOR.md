# EXECUTOR — Award-Level Website Rebuild

A queue without its executor is dead buttons. This Space ships with
exactly two dispatch doors working the same queue, and the executor
procedures below are part of the kit — a rebuild without them is a dead
Space whose buttons queue jobs nothing drains.

Source of truth: the house executor runbook
(`~/workspace/award-level-website-rebuild/executor/README.md`) and the
dispatch code in `source/server/src/actions.ts`
(`briefAssignment` / `rebuildAssignment` / `dispatchBrief` /
`dispatchRebuild`).

## Dispatch

- **On-demand (primary):** `submitRebuild` dispatches the brief executor
  inside the call, and `approveBrief` dispatches the rebuild executor
  inside the call (spawnTask pattern, dedupe keys
  `award-rebuild-brief-<requestId>` / `award-rebuild-rebuild-<requestId>`).
  Work starts on the member's tap.
- **Backstop cron:** `award-rebuild-drain` — action `drainQueue`, owner
  `space:award-level-website-rebuild`. Live interval per the 2026-12-07
  record: **daily at 12:07 PM EST**; the `source/space.json` in this kit
  still shows the older 30m interval (see README § Unverified — resolve
  before shipping). The drain re-dispatches the executor for any queued
  jobs.

## The loop

1. Member submits a website URL + niche.
2. Executor captures the live site and band-maps it, shortlists 3
   Awwwards winners in the niche with full design DNA (palette, stack,
   awards), and writes a cited design brief.
3. Member approves the brief in the Space. No rebuild starts before
   that approval — the server refuses rebuild work on an unapproved
   brief, and the executor never starts one on its own.
4. Executor rebuilds the site section by section under the Design
   Engine contract, scores the rebuild against the brief (verify),
   and delivers the finished, verify-scored redesign as a page the
   member reviews. Nothing is published, posted, or sent anywhere.

## Each run

1. Claim the oldest queued job via `claimNextJob`. If it returns no job,
   end silently. Work one job to a write-back before claiming the next.
2. Work by kind:

### brief

- Read the request via `getRebuild`.
- **Capture** the member's site with a crawl-first fetch (house route:
  `python3 ~/workspace/tools/crawl-first/crawl_first_fetch.py <siteUrl>
  --out <dir>` — Crawl4AI first, Exa only per-URL on crawl failure /
  thin / bot-wall; generic fallback: any HTTP fetch the builder has).
  Band-map the captured page deterministically: sections/headings in
  order, palette notes, stack notes — facts only from the fetched page,
  never invented.
- **ALSO at brief time:** take a full-page screenshot of the member's
  live site (desktop width 1280) and store it with the delivery assets
  as the BEFORE image for the delivery slider. This capture must happen
  before anything is rebuilt. If the screenshot genuinely cannot be
  captured, say so in the brief's evidence gaps; a delivery whose BEFORE
  image is missing fails honestly at delivery time — it never ships
  slider-less.
- **Shortlist 3 Awwwards winners** in the request's niche with design
  DNA (palette, stack, awards) — source each winner through a live
  Awwwards read; a winner that cannot be verified live is dropped from
  the shortlist and the gap is named in the brief, never filled from
  memory.
- **Load the Design Engine — actually read the files:** master contract
  `DESIGN.md`; kit `tokens.css`, `components.css`, `PATTERNS.md`; trade
  bank `INDEX.md`, then the ONE sheet covering the niche, read in full.
  The member's site is a CLIENT site: palette, type pairing, and hero
  pattern come from that trade sheet + the member's own captured record
  — never P&R green by default. The master contract's discipline always
  applies: tokens only, one accent, kit components only, real details
  only. If no trade sheet covers the niche, record `tradeSheet` as `""`
  and work from the master contract's discipline alone, saying so in the
  brief. There is no opt-out from the contract.
- **Two-pass critique (mandatory, recorded):** Pass 1 — plan tokens, type
  pairing, and hero from the trade sheet and the member's real world
  (their trade, materials, vernacular, real photos). Pass 2 — critique
  that plan against the contract's banned AI defaults (generic cream +
  any-serif + terracotta, near-black + acid green, broadsheet hairlines,
  identical SaaS card grids, eyebrows without the dash rule, pink/purple
  gradients, glow, the retired Ink skin) and record what changed and why
  in `designEngine.critiqueNotes`.
- **Draft the cited design brief:** the member site's band map, the 3
  references with DNA + citations, the section-by-section rebuild plan,
  the motion notes, and the explicit evidence gaps. Inspiration only: an
  ORIGINAL redesign direction, never a copy of any winner's design.
- **Write back** with `recordBriefResult`: capture, references (exactly
  3), briefText, designEngine provenance. The Space stores the brief and
  marks the request brief-ready — awaiting the member's approval.

### rebuild

- Read the request via `getRebuild`. The brief must be approved — an
  unapproved brief is a failed job with that reason, never a quiet skip.
- **Build** the finished redesign section by section under the Design
  Engine contract (re-read the contract, kit, patterns, and the trade
  sheet recorded in the brief's provenance before building): an original
  redesign inspired by the brief's references, never a copy of a winner's
  design and never republished Awwwards screenshots or assets. Build
  only from kit components and kit tokens: no new hex values, fonts,
  radii, or shadows in the page; one accent; one primary action per
  screen.
- **Publish** the redesign on the delivery lane as a page built to the
  "Delivery page" standard below, and **score it against the brief
  (verify)**: band-map coverage (every planned section present, in
  order) + motion/typography notes measured from the delivered page — a
  verifyScore out of 100 with verifyNotes naming what passed and what
  did not. A rebuild that does not pass its own verify is a failed job
  with the real reason, not a shipped substandard page.
- **Complete the agent handoff** below before writing back.
- **Write back** with `recordRebuildResult`: deliveryUrl, verifyScore,
  verifyNotes, finishGate. The Space marks the request ready (delivered).

### Agent handoff (standing delivery step)

A rebuild delivery is **not complete** until its delivery page carries
the agent handoff and its downloadable package:

1. Generate a per-rebuild `BUILD-PROMPT.md` from that rebuild's own
   Space record only: approved brief, capture/band map, the 3 Awwwards
   references + design DNA, Design Engine provenance (contract, trade
   sheet, token palette, kit components), the actual delivered output
   files, the finish-gate record, evidence gaps, and the verify checklist
   the member's agent must rerun. No invented facts; missing record
   fields are named as gaps. Skeleton:
   `templates/per-rebuild-BUILD-PROMPT.template.md` — a completed
   per-rebuild prompt is required; the blank template never ships as the
   handoff.
2. Add a **Take it to your agent** section to the delivery page with the
   full prompt in a copyable block, a download link for one package
   containing `BUILD-PROMPT.md` + the delivered files under `rebuild/`,
   and this instruction verbatim: "Paste this into your Muse or
   Agent37 — it rebuilds this design on your own site."
3. Verify the live page returns 200, the prompt block contains the
   request's real brief/provenance values, the package downloads and
   unzips to the expected files, and the Space record still reads ready
   with the same deliveryUrl / verifyScore.

- On failure at any step: `recordJobFailure` with the real reason.
  Never invent site content, winners, DNA, briefs, or scores.
- Transient-error retry: on a transient Space-worker error, wait ~60
  seconds and retry up to 3×; a recovered call counts as success. Never
  blindly retry a write whose outcome is unknown — read back first
  (`getStudio` / `getRebuild`).

## Delivery page (standing standard)

Every delivered rebuild ships as ONE page (house temp lane: 7-day life,
warm skin) in this order:

1. **Before/after slider first.** The member's ORIGINAL site on the
   left, the REBUILT page on the right, one drag handle the visitor
   slides to wipe between them (mouse, touch, and keyboard via a range
   input). Both sides are full-page screenshots at the same width (1280),
   top-aligned — never an iframe of the member's live site (arbitrary
   sites block framing). Labels: "Your site today" / "Your rebuild". The
   BEFORE screenshot is the one captured at brief time; the AFTER
   screenshot is taken from the finished rebuild at delivery time.
2. **The rebuild itself**, live on the same page below the slider (the
   rebuild page as a sibling file, framed in at full height, with a link
   to open it on its own page).
3. **The record**: verify score + verify notes, and the Design Engine
   finish-gate checklist with each check's status — the same record
   written back to the Space.

No delivery page ships without the slider. If the BEFORE screenshot
genuinely cannot be captured, the delivery fails honestly with that
reason (`recordJobFailure`) rather than shipping slider-less. A
retrofit exception: for a rebuild delivered before this standard
existed, the BEFORE may be captured from the member's live site at
retrofit time — legitimate only because the rebuild never touches the
live site — and the page labels it exactly that way ("captured from your
live site").

Screenshot tooling (house route): Playwright driving Chrome; Chromium
cannot use the house egress proxy's basic auth directly, so route it
through a local no-auth CONNECT relay that adds the auth upstream. Any
headless browser the builder has is the generic equivalent — never print
or store a proxy credential.

## Hard rules

- No keys, endpoints, or secrets ever enter the Space. All fetching and
  building rides the member's own agent's connections from the executor
  side of the queue.
- Inspiration only: the rebuild is an ORIGINAL redesign inspired by
  references. Awwwards content remains its creators' property; Awwwards
  terms reserve commercial use. Never copy a winner's design wholesale,
  never republish Awwwards screenshots or assets.
- Approval-gated by design: the brief is drafted, the member approves,
  then the rebuild runs. No rebuild without the brief approval on the
  record.
- Nothing publishes, posts, or sends from this lane. The delivered
  redesign is a page the member reviews; nothing goes live on their
  behalf, ever.
- Dedup is law: one queued/claimed job per request per kind; a brief
  already written is never re-drafted by a second claim. If a write's
  outcome is unknown, read back before repeating it.
