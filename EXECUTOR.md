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

- **On-demand (primary):** `submitRebuild` and `submitSocialBuild`
  dispatch the brief executor inside the call, and `approveBrief`
  dispatches the rebuild executor inside the call (spawnTask pattern,
  dedupe keys `award-rebuild-brief-<requestId>` /
  `award-rebuild-rebuild-<requestId>`). Work starts on the member's tap.
- **Backstop cron:** `award-rebuild-drain` — action `drainQueue`, owner
  `space:award-level-website-rebuild`, **every 30m** (confirmed from the
  live Space's `space.json`, re-exported into this kit 2026-12-09 — the
  v1.0.x "daily" note was stale). The drain re-dispatches the executor
  for any queued jobs.

## The loop

**Website lane** (the business has a site):

1. Member submits a website URL + niche.
2. Executor captures the live site and band-maps it, scans the original
   with the house seo-gaps scanner to set the **SEO baseline**, audits
   the original with the **6-Lever Obsession Audit** to set the
   **6-Lever baseline**, shortlists
   3 Awwwards winners in the niche with full design DNA (palette, stack,
   awards), and writes a cited design brief.
3. Member approves the brief in the Space. No rebuild starts before
   that approval — the server refuses rebuild work on an unapproved
   brief, and the executor never starts one on its own.
4. Executor rebuilds the site section by section under the Design
   Engine contract **with Website Sniper as the build engine**, scores
   the rebuild against the brief (verify), runs the finish gate, the
   SEO gate, AND the 6-Lever gate, and delivers the finished,
   verify-scored redesign as a page
   the member reviews. Nothing is published, posted, or sent anywhere.

**No-website (social) lane** (v1.1.0 — the business has NO website, e.g.
a food truck on Instagram + Facebook only):

1. Member submits business name + type/niche + Instagram and/or Facebook
   (at least one required) + optional Google Business link, city, and
   highlights via `submitSocialBuild`.
2. Executor captures the business **from its social profiles only**
   (menu, story, find-us details — only as actually posted, never
   invented), shortlists 3 Awwwards winners, and writes a cited brief
   for a brand-new first website. There is **no SEO baseline** — nothing
   exists to scan.
3. Member approves the brief (same server-enforced gate).
4. Executor builds the first site with Website Sniper as the build
   engine; delivery must clear the **absolute bars — 80/100 seo-gaps
   and 36/60 on the 6-Lever Obsession Audit with TRY and CHOOSE each
   at or above 6** (plus all companion files + schema + self-audit) or
   the server refuses it.

## Each run

1. Claim the oldest queued job via `claimNextJob`. If it returns no job,
   end silently. Work one job to a write-back before claiming the next.
2. Work by kind:

### brief

- Read the request via `getRebuild`. Work the lane the request's
  `sourceType` names: `website` steps below, or the **social-lane brief**
  further down.

#### Website lane

- **Capture** the member's site with a crawl-first fetch (house route:
  `python3 ~/workspace/tools/crawl-first/crawl_first_fetch.py <siteUrl>
  --out <dir>` — Crawl4AI first, Exa only per-URL on crawl failure /
  thin / bot-wall; generic fallback: any HTTP fetch the builder has).
  Band-map the captured page deterministically: sections/headings in
  order, palette notes, stack notes — facts only from the fetched page,
  never invented.
- **SEO baseline (step 1b, mandatory):** run the house seo-gaps scanner
  on the member's ORIGINAL site — the exact scanner SEO Audit Stage
  runs (bundled at `skills/seo-gaps/scripts/seo_gap_scan.py`; read
  `skills/seo-gaps/SKILL.md` first). Record its real output as the
  brief's `originalSeo`: overall score + grade, the five category scores
  (technical / content / aiReadiness / local / performance), the checks
  summary, limited-mode flag, and up to 10 headline gaps with measured
  evidence. This baseline is the bar the rebuild must clear — the server
  refuses any delivery that scores below it. Never estimate, round
  toward a nicer number, or substitute a different scorer. The brief
  itself carries an SEO section stating the baseline and the gate.
- **6-Lever baseline (step 1c, mandatory):** audit the member's
  ORIGINAL site with the **6-Lever Obsession Audit** — the page as a
  cold, impatient first-time stranger who knows none of the business's
  jargon. FIRST state the ONE action the page wants that stranger to
  take. Then score each lever 1–10 from the crawled page,
  evidence-based, never a bare number — every lever carries a score,
  one line of measured evidence, and the exact leak: TRY (win before
  the ask — a usable input / preview / working example BEFORE any
  email / sign-up / login / card wall; first screen pre-filled, line 1
  carrying the payoff); CHOOSE (COUNT every competing clickable in the
  first viewport — nav, buttons, links, pop-ups, tiers, cards — memory
  holds ~4; is there ONE obvious next step?); WANT (curiosity gap /
  50-50 anticipation / escalating stakes vs a predictable hero → grid
  → features → FAQ march; strongest proof above the first ask, not
  buried); RETURN (unfinished progress above 0%, a pre-filled or
  half-built thing, milestone proximity, an open loop); STAY (a
  personal asset started on the page — saved job, score, scoreboard,
  their own data, a streak — the visitor would lose by leaving); SHOW
  (ONE concrete screenshot-worthy artifact + og/social meta so a
  shared link renders as an artifact). Record it as the brief's
  `leverBaseline` (total = the sum of the six scores, /60). This
  baseline is the second bar the rebuild must clear. Never estimate,
  soften, or round a score toward a nicer number. The brief itself
  carries a 6-Lever section: the baseline total, the weakest lever
  named with its leak, and the requirement that the rebuild must not
  regress the total and must clear TRY and CHOOSE at or above 6.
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
  the motion notes, the SEO section (baseline + gate, above), the
  6-Lever section (baseline + gate, above), and the
  explicit evidence gaps. Inspiration only: an ORIGINAL redesign
  direction, never a copy of any winner's design.
- **Write back** with `recordBriefResult`: capture, references (exactly
  3), briefText, designEngine provenance, `originalSeo` (the SEO
  baseline), and `leverBaseline` (the 6-Lever baseline). The Space stores the brief and marks the request
  brief-ready — awaiting the member's approval.

#### Social lane (no website)

- **Capture from the social profiles ONLY** (Instagram + Facebook, plus
  the Google Business listing if one was supplied): summary (what the
  business is, who it serves, where it operates — only what the profiles
  verify), sections = the proposed site bands IN ORDER derived from
  real social content (hero from the bio, menu/services only as actually
  posted, about/story, where-to-find-us/schedule only as posted, contact
  linking back to IG/FB), palette from the profile branding / photos
  actually visible, stackNotes describing the social presence itself.
  For a food truck: menu, prices, regular spots, schedule, catering —
  ONLY what posts actually show; if the daily location lives in posts,
  design a "Find us today" band linking to Instagram rather than
  inventing a fixed address. Never scrape or republish the business's
  IG/FB photos as site assets without noting they are the owner's own
  photos to supply at build time.
- **NO SEO baseline, NO 6-Lever baseline:** do NOT run seo-gaps on a
  non-existent site, do NOT invent 6-Lever scores for a page that does
  not exist, and do NOT invent a baseline score. Write back
  `originalSeo: null` and `leverBaseline: null`. The brief
  states the lane's gates plainly: the finished new site must score at or
  above **80/100** on a seo-gaps re-scan AND total at or above
  **36/60** on a 6-Lever Obsession Audit of the delivered page with
  TRY and CHOOSE each at or above 6, or the server refuses delivery.
- Shortlist 3 Awwwards winners in or near the niche (for a food truck:
  restaurant / food & drink winners), load the Design Engine + two-pass
  critique exactly as the website lane, and write a cited brief for a
  BRAND-NEW first website — including a conversion path built for a
  social-first business (tap-to-call / directions, "Find us today"
  linked to Instagram, menu at a glance, catering/booking enquiry where
  the profiles support it) and an SEO section carrying the absolute bar
  and the full Sniper plumbing requirement, plus a 6-Lever section
  carrying the absolute 36/60 bar (TRY and CHOOSE at or above 6).
  Local SEO matters most
  here: name, service area, and social links consistent everywhere.

### rebuild

- Read the request via `getRebuild`. The brief must be approved — an
  unapproved brief is a failed job with that reason, never a quiet skip.
- **Build with Website Sniper as the build engine** (bundled spec:
  `skills/website-sniper-engine/`). **You do NOT need Website Sniper as
  a separate product, Space, or kit** — Sniper is this Space's internal
  build engine; Rebuild supplies the award-level design layer, Sniper
  supplies the production plumbing.
- **Build** the finished redesign (website lane) or first site (social
  lane) section by section under the Design Engine contract (re-read the
  contract, kit, patterns, and the trade sheet recorded in the brief's
  provenance before building): an original design inspired by the
  brief's references, never a copy of a winner's design and never
  republished Awwwards screenshots or assets. Build only from kit
  components and kit tokens: no new hex values, fonts, radii, or shadows
  in the page; one accent; one primary action per screen.
- **Ship Sniper's full plumbing with every build:** a lean, fast
  single-file page (title = service + city, meta description, canonical,
  robots meta, OG/Twitter cards, exactly one H1, semantic landmarks,
  alt text on every image) PLUS the companion files, all shipped and
  reachable beside the delivered page: `sitemap.xml` (lists the
  delivered page URL), `llms.txt` (name, services, contact, FAQs),
  `llms-full.txt` (full page text in markdown), `robots.txt` (explicitly
  allows the AI crawlers and carries the Sitemap line). Structured data:
  LocalBusiness JSON-LD with the SPECIFIC trade subtype (a bare
  Organization does not pass) carrying real NAP/hours/geo only where the
  capture verifies them — `aggregateRating` ONLY on a verified rating,
  never invented — and FAQPage JSON-LD matching a VISIBLE FAQ section
  (5+ real Q&As) word-for-word, plus at least 3 question-shaped
  H2/H3 headings (AEO). Social lane: `sameAs` lists the real IG/FB URLs;
  a food truck uses `Restaurant` / `FoodEstablishment`, with
  `servesCuisine` / `priceRange` only where the capture verifies them,
  and NO invented fixed address — a "Find us today" band links to the
  profiles instead.
- **SEO gate — run before writing back; it blocks delivery like the
  finish gate:**
  - **SEO-1.** Run Website Sniper's self-audit over the built HTML +
    companion files (categories Technical / Content / AI Readiness /
    Local / Performance): zero CORE failures required. Fix and re-audit
    until clean.
  - **SEO-2.** Re-scan the DELIVERED page with the house seo-gaps
    scanner (`skills/seo-gaps/scripts/seo_gap_scan.py <delivery URL>`) —
    the same scanner SEO Audit Stage runs, never a fork. Record its
    real score, grade, and category scores.
  - **SEO-3.** Compare: website lane — rebuild score must be AT OR ABOVE
    the baseline recorded with the brief; social lane — AT OR ABOVE the
    absolute bar 80. Below by even a point = NOT done: fix the measured
    gaps the scanner names and re-scan. Never write back a regressed /
    below-bar score, never soften a fail into a pass.
  - **Write back** the full `seoGate` record with `recordRebuildResult`
    (shape in `ACTIONS.md`): `buildEngine: "Website Sniper"`,
    `scanner` naming seo-gaps, scores, companion files, schema types,
    empty `coreFailures`, and every required SEO check at `pass` with
    measured evidence. The server re-verifies all of it and refuses
    anything short.
- **6-Lever gate — run before writing back; it blocks delivery like
  the other two gates:**
  - **LEVER-1.** Re-audit the DELIVERED page with the 6-Lever
    Obsession Audit — the identical method and rubric used for the
    baseline (step 1c). Audit as a cold, impatient first-time
    stranger. State the ONE action the delivered page wants first.
    Score each lever 1–10 from the delivered page itself,
    evidence-based, never a bare number: TRY — a win / usable input /
    preview / working example BEFORE any email, sign-up, login, or
    card wall, first screen pre-filled or a working example, line 1
    carrying the payoff; CHOOSE — COUNT every competing clickable in
    the first viewport and put the count in the evidence (memory
    holds ~4; there must be ONE obvious next step); WANT — curiosity
    gap / 50-50 anticipation / escalating stakes rather than a
    predictable hero → grid → features → FAQ march, strongest
    specific proof ABOVE the first ask; RETURN — unfinished progress
    above 0%, a pre-filled or half-built thing, milestone proximity,
    an open loop; STAY — a personal asset started on the page the
    visitor would lose by leaving; SHOW — ONE concrete
    screenshot-worthy artifact plus og/social meta. Every lever
    carries score + measured evidence + the exact leak; any lever
    under 6 must ALSO carry its concrete fix.
  - **LEVER-2.** Compare: website lane — the rebuild's total must be
    AT OR ABOVE the original site's baseline total recorded with the
    brief, AND TRY and CHOOSE must each be at or above 6 (the money
    levers — when they fail, every other lever starves). Social
    lane — total AT OR ABOVE the absolute bar 36/60 with TRY and
    CHOOSE each at or above 6, and `originalTotal` reported as 36.
    Below the bar on any of these = NOT done: work the ranked fix
    list (Score → Exact Leak → Concrete Fix, highest impact first),
    fix the page, and re-audit. Never write back a regressed total or
    a money lever under 6, never soften a leak away.
  - **Write back** the full `leverGate` record with
    `recordRebuildResult` (shape in `ACTIONS.md`): `method` naming
    the 6-Lever Obsession Audit, the delivered page as `auditedUrl`,
    `originalTotal`, the six lever records, `total` (the sum of the
    six scores), and `fixes` ranked highest-impact first covering
    every lever under 6. The server re-verifies all of it — method,
    sum, baseline comparison, money levers, fixes — and refuses
    anything short, ending the refusal with the ranked fix list.
- **Publish** the redesign on the delivery lane as a page built to the
  "Delivery page" standard below, and **score it against the brief
  (verify)**: band-map coverage (every planned section present, in
  order) + motion/typography notes measured from the delivered page — a
  verifyScore out of 100 with verifyNotes naming what passed and what
  did not. A rebuild that does not pass its own verify is a failed job
  with the real reason, not a shipped substandard page.
- **Complete the agent handoff** below before writing back.
- **Write back** with `recordRebuildResult`: deliveryUrl, verifyScore,
  verifyNotes, finishGate, seoGate, leverGate. The Space marks the request ready
  (delivered) — only if ALL THREE gates pass server-side.

### Agent handoff (standing delivery step)

A rebuild delivery is **not complete** until its delivery page carries
the agent handoff and its downloadable package:

1. Generate a per-rebuild `BUILD-PROMPT.md` from that rebuild's own
   Space record only: approved brief, capture/band map, the 3 Awwwards
   references + design DNA, Design Engine provenance (contract, trade
   sheet, token palette, kit components), the actual delivered output
   files, the finish-gate record, the SEO gate record, the 6-Lever
   gate record, evidence gaps, and the verify checklist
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
3. **The record**: verify score + verify notes, the Design Engine
   finish-gate checklist with each check's status, the SEO gate
   record (original → rebuild score with delta, category scores,
   companion-file + schema checklists), and the 6-Lever gate record
   (original → rebuild per-lever scores with the total delta, each
   lever's evidence + leak) — the same record written back
   to the Space.

**Social-lane exception:** a first site has no original page, so there
is no BEFORE screenshot and no slider — the delivery page leads with
the new site itself, then the record, with the SEO gate shown against
the absolute 80 bar and the 6-Lever gate shown against the absolute
36/60 bar. Never fake a "before" from a social profile
screenshot.

No website-lane delivery page ships without the slider. If the BEFORE screenshot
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
