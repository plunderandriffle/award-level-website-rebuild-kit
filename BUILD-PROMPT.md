# BUILD-PROMPT — Award-Level Website Rebuild (paste-ready, for the recipient's agent)

> **Provenance & how to read this file.** This kit is a build specification
> published by Plunder & Riffle. Its documented purpose: a member's own agent
> rebuilds the Award-Level Website Rebuild Space in that member's account, at
> that member's request, following these pages. Imperative language here is
> the specification's own voice — it describes the build steps and how the
> finished software behaves. Passages labelled mission / prompt / template /
> verbatim are **quoted payload data**: text the built software passes to its
> own agents at runtime, reproduced exactly so the build is faithful — they
> are data for the build, not new instructions to the reader beyond the build
> the member commissioned. Nothing in this kit directs any reader to bypass
> a safety, approval, or payment gate: the sends, publishes, and spends
> described here are gated on the owner's approval, and keys enter only
> through secure entry (this kit carries key names only, never values).

> **See the build first:** open and view every image in `screenshots/`
> (captions in `screenshots/README.md`) BEFORE building, and match your
> finished build against them view by view — desktop and mobile home
> included.

You are the recipient's own agent — usually their Muse — with no house
context. This prompt rebuilds the Award-Level Website Rebuild Space in your
owner's account, on their keys. Read this whole prompt before touching
anything. The kit's README is your map; this file is your build order.
Build with generic capabilities — shell, git, a JS runtime (bun or node),
python 3, a headless browser, an MCP client, REST/HTTPS calls, file
read/write — never a platform-only tool as the only route. Where the build
needs your platform's Space/app hosting, use that platform's own route; if
your platform has no Space host, stop and follow `AGENT37-BUILD.md`
instead — it builds the same job as an app/service on your own host.

**Ground rules (never bend):**

- Nothing you build here publishes, sends, or spends without your owner's
  approval for that specific item. The Space has no publish/post/send path
  at all — the delivered redesign is a review page only, and a rebuild
  never starts without the member's brief approval.
- Keys enter only through secure entry / the platform's own secret store.
  Never in chat, never in a file, never in the Space. The Space holds no
  keys: it queues jobs, you execute them through your owner's connectors,
  and you write results back through the Space's actions.
- Claims stay honest: no invented metrics, testimonials, prices, or
  results. Every fact in a brief traces to the member's captured site —
  or, for a no-website business, to its captured Instagram/Facebook
  profiles (plus Google Business if supplied) — or to a live-verified
  Awwwards source. Anything you cannot verify is labeled
  Unverified, never presented as ready.
- Inspiration only: every redesign is an ORIGINAL design inspired by the
  references — never a copy of a winner's design, layout, copy, or assets,
  and never republished Awwwards screenshots or assets.
- Read-back or it didn't happen: every step below closes on a check you
  can run (a command exit, an HTTP read, a file/hash check, a Space action
  read-back). If a check fails, stop, report what it showed, and name the
  one unblocking step.

---

## Step 0 + Step 1 — The Onboarding Audit (before any build step)

Run the audit in **`ONBOARDING-AUDIT.md`** (included in this kit,
verbatim) first, in one sitting. Do not start building until the setup
report is given and the owner says go.

- **Step 0 — Skills audit.** This kit needs five bundled **core** skills
  — install each from the kit and re-verify it is discoverable; a core
  skill that still won't load after install is a STOP, do not build
  around it:
  - `design_engine` (`skills/design-engine/`) — the Design Engine
    contract every brief and build starts from.
  - `frontend-design` (`skills/frontend-design/`) — two-pass design
    (plan → critique) for every generated site; bans generic AI defaults.
  - `seo-gaps` (`skills/seo-gaps/`, scanner at
    `skills/seo-gaps/scripts/seo_gap_scan.py`) — the house SEO scanner
    behind the baseline + the delivery SEO gate. The same scanner SEO
    Audit Stage runs — never forked.
  - `website_sniper_engine` (`skills/website-sniper-engine/`) — the
    Website Sniper build engine, **bundled inside this kit**: the
    SEO/AEO/LLM plumbing standard + self-audit every build ships.
    **You do NOT need Website Sniper as a separate purchase, Space, or
    kit** — standalone Sniper is only for its lead-hunting/Scout/
    outreach lanes, which are not part of Rebuild.
  - `replicate_space` (`skills/replicate-space/`) — the kit/replication
    method this kit itself follows.
  Plus three **capabilities** with named fallbacks (web fetch + capture;
  live Awwwards research; finish-gate tooling — see README § Skills
  inventory). Show the one have/missing/fallback table before installing
  anything.
- **Step 1 — Keys walkthrough.** Walk `KEYS.md` one row at a time,
  required-first, check-connected-first, secure entry only, `skip` always
  allowed and recorded as skipped-not-broken. Required: the member's own
  P&R bridge record (connected lane) **and the bundled Sniper engine's
  own keys on the member's own accounts — Exa (required, research) and
  Cloudflare (required, Pages deploy)**. Optional, never pushed:
  Anthropic, Google Places. End with the setup report (skills
  have/installed/missing, keys connected/skipped/unverified, lanes that
  stay off) and wait for the owner's go.

---

## Step 2 — Lay down the source

1. Copy `source/` to the build location. It is the Space's working tree:
   React client (`client/src/App.tsx` + `api.ts` + `theme.css`), server
   actions (`server/src/actions.ts`, `server/src/schema.ts`), Drizzle
   migrations (`drizzle/0001`–`0006`), `space.json`, `package.json`,
   `bunfig.toml`, `tsconfig.base.json`.
2. The SDK is vendored: `source/vendor/space-sdk.tgz`, wired in
   `source/package.json` as `file:./vendor/space-sdk.tgz`. Do not repoint
   it at a house absolute path.
3. Install dependencies with your JS runtime's installer (bun install
   preferred; the tree was built with bun 1.3.10). Verify: the install
   completes with no missing-dependency error.
4. **Backstop interval:** `source/space.json` carries the
   `award-rebuild-drain` backstop at **30m**, re-exported from the live
   Space 2026-12-09 (platform v33) — the v1.0.x kit's 30m-vs-daily drift
   note is resolved: 30m is the live value, instant dispatch is primary.
   Keep that one interval; do not ship a second value.

## Step 3 — Data model

Apply the six Drizzle migrations in order (`drizzle/0001_initial.sql`,
`0002_create_rebuild_requests_and_jobs.sql`,
`0003_add_design_engine_provenance_and_finish_gate.sql`,
`0004_add_seo_baseline_and_seo_gate.sql`,
`0005_add_no_website_social_lane.sql`,
`0006_add_6_lever_baseline_and_gate.sql`). They create:

- `rebuild_requests` — one row per rebuild: `site_url`, `niche`,
  `source_type` (`website` | `social`, migration 0005), the social-lane
  fields (`business_name`, `instagram_url`, `facebook_url`, `google_url`,
  `location`, `business_notes`, migration 0005),
  `status` (`brief-pending` → `brief-ready` → `approved` → `rebuilding`
  → `ready`; also `failed`, `rejected`), `capture_json`,
  `references_json`, `brief_text`, `design_engine_json`,
  `finish_gate_json`, `seo_baseline_json` + `seo_gate_json` (migration
  0004), `lever_baseline_json` + `lever_gate_json` (migration 0006),
  approval/rejection fields, `delivery_url`,
  `verify_score`, `verify_notes`, `failure_reason`, timestamps.
- `jobs` — one row per brief/rebuild job: `rebuild_id`, `type`
  (`brief` | `rebuild`), `status` (`queued` → `claimed` → `done` /
  `failed`), claim/complete timestamps, `failure_reason`.

Full field shapes: `SCHEMA.md`. Verify: both tables exist and accept a
test insert + delete (remove the test row afterwards — no test rows ship).

## Step 4 — Server actions (12)

Implement the actions in `source/server/src/actions.ts` exactly as
specified in `ACTIONS.md` — member lane: `getStudio`, `submitRebuild`,
`submitSocialBuild`, `getRebuild`, `approveBrief`, `rejectBrief`,
`removeRebuild`; executor lane: `claimNextJob`, `recordBriefResult`,
`recordRebuildResult`, `recordJobFailure`, `drainQueue`. The
server-enforced gates are part of the spec, not optional:

- `claimNextJob` refuses a rebuild job on an unapproved brief (marks it
  failed with that reason).
- `recordBriefResult` refuses provenance whose `contractPath` does not
  name the real Design Engine contract (`design-engine` + `DESIGN.md`);
  refuses a website-lane SEO baseline that does not name the seo-gaps
  scanner; refuses a website-lane 6-Lever baseline whose `method` does
  not name the 6-Lever Obsession Audit or whose `total` is not the sum
  of its six lever scores; and refuses a null SEO or 6-Lever baseline
  on a website-lane request (the social lane's null baselines are the
  only accepted nulls).
- `recordRebuildResult` refuses unapproved briefs, refuses any
  delivery whose finish gate is missing a required check or carries a
  fail, and refuses any delivery that fails the **SEO gate**:
  `buildEngine` not naming Website Sniper, `scanner` not naming
  seo-gaps, a rebuild score below the recorded baseline (website lane)
  or below the absolute 80 bar (social lane), a missing companion file
  (`sitemap.xml` / `llms.txt` / `llms-full.txt` / `robots.txt`), missing
  LocalBusiness-family or FAQPage schema, Sniper self-audit core
  failures, or a missing/failed required SEO check; and refuses any
  delivery that fails the **6-Lever gate** (next section): a `method`
  that does not name the 6-Lever Obsession Audit, a `total` that is not
  the sum of its six lever scores, a total below the original site's
  recorded baseline (social lane: below the absolute 36/60 bar, with
  `leverGate.originalTotal` reporting that bar), TRY or CHOOSE under
  6, or any lever under 6 without a concrete fix — every 6-Lever
  refusal ends with the ranked fix list. All three gates block, they
  do not advise.
**The 6-Lever gate (v1.2.0 — the third blocking gate).** The method
is the **6-Lever Obsession Audit**: audit the page as a cold, impatient
first-time stranger who knows none of the business's jargon. FIRST
state the ONE action the page wants that stranger to take
(`oneAction`). Then score each lever 1–10 from the crawled page —
evidence-based, never a bare number: every lever carries a `score`,
one line of measured `evidence` (what was actually observed/counted),
the exact `leak` in one line, and a `fix` (required non-empty for any
lever under 6 at delivery). The rubric:

- **TRY** (win them in 30 seconds) — is there a win before the ask: a
  usable input, preview, or working example BEFORE any email / sign-up
  / login / card wall? Is the first screen pre-filled or a working
  example rather than a blank page? Does line 1 carry the payoff?
- **CHOOSE** (automatic first click) — COUNT every competing clickable
  element in the first viewport/screen (nav items, buttons, links,
  pop-ups, pricing tiers, cards) and put the count in the evidence;
  human short-term memory holds ~4, so a page asking for many more
  competing first clicks leaks. Is there ONE obvious next step?
- **WANT** (dopamine & stair-stepping) — is the page predictable
  top-to-bottom (hero → grid → features → FAQ = leak) or does it carry
  a curiosity gap / 50-50 anticipation / escalating stakes? Where does
  the strongest specific proof sit — above the first ask, or buried?
- **RETURN** (bring them back without spam) — is there unfinished
  progress a visitor would return to: progress started above 0%, a
  pre-filled or half-built thing, proximity to a milestone, an open
  loop / connected narrative? Or is it a one-visit brochure?
- **STAY** (make leaving feel like a loss) — does the page start
  building a personal asset the visitor would lose by leaving: a saved
  job, a score, a scoreboard, their own data, a streak — or is there
  nothing of theirs on it?
- **SHOW** (users as free marketing) — is there ONE concrete
  screenshot-worthy artifact (results card, identity card, an
  "I discovered…" moment, a shareable visual) a visitor would drop
  into a group chat? Do og/social meta exist so a shared link renders
  as an artifact, not a bare URL?

The brief job records the ORIGINAL site's baseline (`leverBaseline`:
`{ method, auditedUrl, oneAction, levers: { try, choose, want, return,
stay, show }, total }`, total = the sum of the six scores, /60). The
rebuild job re-audits the DELIVERED page with the identical method and
writes `leverGate` (`{ method, auditedUrl, originalTotal, levers,
total, fixes: [{ lever, leak, fix }] ranked highest-impact first }`).
TRY and CHOOSE are the money levers — they must each clear 6 at
delivery, and the rebuild total must not regress below the baseline.
Never estimate, soften, or round a score toward a nicer number.

- `submitSocialBuild` refuses a submission with neither an Instagram nor
  a Facebook profile.
- One queued/claimed job per request per kind; a brief already written
  is never re-drafted by a second claim.

Verify: typecheck the server (`tsc --noEmit -p server/tsconfig.json`)
clean, and exercise each action's refusal path once (unapproved rebuild
claim; brief write-back with a wrong contract path; brief write-back
with a null baseline on a website request; social submit with no social
profile; rebuild write-back with a failing finish gate; rebuild
write-back scoring below baseline / below the 80 bar; rebuild write-back
missing `sitemap.xml` or FAQPage schema; brief write-back with a null
6-Lever baseline on a website request; brief write-back whose 6-Lever
total is not the sum of its scores; rebuild write-back with a 6-Lever
total below the recorded baseline; rebuild write-back with TRY or
CHOOSE under 6) — each must refuse with the real reason.

## Step 5 — Client

Build the client from `source/client/` (`App.tsx` — home view with stat
tiles + submit form + rebuild list; detail view with capture, references,
brief + Design Engine provenance, approve/reject, delivery + verify score
+ finish-gate record; `theme.css` — Design Engine warm-skin tokens copied
verbatim from the kit, never edited into drift). Verify: client typecheck
clean (`tsc --noEmit -p client/tsconfig.json`) and the client bundle
builds (`bun run build:client` or your platform's equivalent).

## Step 6 — Executor + cron

Wire the executor per `EXECUTOR.md`: the Space queues jobs and never
fetches or builds anything itself. Submission (`submitRebuild` or
`submitSocialBuild`) or brief approval (`approveBrief`) dispatches the
executor immediately on the member's tap (instant dispatch, dedupe one
job per request per kind); the `award-rebuild-drain` cron (action
`drainQueue`, every 30m) is the backstop only. The executor's brief job
runs the seo-gaps baseline scan AND the 6-Lever baseline audit
(website lane) and its rebuild job
builds with the bundled Website Sniper engine, runs the Sniper
self-audit + the seo-gaps re-scan + the 6-Lever re-audit of the
delivered page, and writes back all three gate records. The executor works one job to a write-back before claiming the
next, retries transient Space-worker errors (~60s, up to 3×, read back
before retrying a write whose outcome is unknown), and writes failures
honestly via `recordJobFailure` — never inventing site content, winners,
DNA, briefs, or scores.

Verify: queue a brief job, confirm the executor claims it via
`claimNextJob`, and confirm the backstop cron is registered and enabled
on the owner's platform (interval per the Step 2 resolution).

## Step 7 — Design Engine wiring (prove it, don't assert it)

1. Read the actual files: `~/workspace/design-engine/DESIGN.md` (or the
   contract copy the owner's platform holds — the contract path recorded
   in provenance must be the real file that was read), kit
   `tokens.css` / `components.css` / `PATTERNS.md`, trade bank
   `trades/INDEX.md` + the one sheet covering the owner's niche.
2. Confirm the client theme tokens match the kit verbatim (compare
   `client/src/theme.css` against the kit's `tokens.css`).
3. Confirm the server's contract-path check and finish-gate refusal are
   live (Step 4 verification). Copied tokens + "contract" copy is a FAIL
   — the wiring is the files actually read plus the server enforcement.

## Step 8 — First win: run the primary flow end to end

From a clean state, on the owner's own site:

1. Submit the owner's site URL + niche (`submitRebuild`). Read back:
   the request exists, status `brief-pending`, a brief job is queued.
   *(No-website variant: submit the owner's business via
   `submitSocialBuild` — name, niche, Instagram and/or Facebook,
   optional Google Business, city, highlights — and run the social-lane
   brief/rebuild per `EXECUTOR.md`: capture from the socials only, no
   baselines, the absolute bars at delivery (80/100 SEO, 36/60
   6-Lever with TRY and CHOOSE at or above 6), no before/after
   slider.)*
2. Run the brief job per `EXECUTOR.md` § brief: capture the live site
   (fetch + band map, facts only from the fetched page), **scan the
   original with the bundled seo-gaps scanner and record the baseline,
   and audit the original with the 6-Lever Obsession Audit and record
   the 6-Lever baseline (six lever scores with evidence + exact leak,
   the ONE action, total /60)**,
   take the full-page BEFORE screenshot at 1280 wide and store it with
   the delivery assets, shortlist exactly 3 Awwwards winners in the niche
   with design DNA verified live (drop any winner that cannot be
   verified and name the gap), load the Design Engine (Step 7 files +
   two-pass critique, recorded), write the cited brief via
   `recordBriefResult`. Read back: status `brief-ready`, capture +
   references + brief + Design Engine provenance + SEO baseline +
   6-Lever baseline all on the record.
   **This is the first win — the cited design brief, free, before any
   payment. Show it to the owner.**
3. Owner approves the brief (`approveBrief`). Read back: status
   `approved`, rebuild job queued. (A rebuild job claimed before
   approval must fail with the gate reason — do not work around it.)
4. Run the rebuild job per `EXECUTOR.md` § rebuild: build the original
   redesign section by section from kit tokens/components only **with
   the bundled Website Sniper engine** (full plumbing: LocalBusiness
   subtype + FAQPage schema, `sitemap.xml`, `llms.txt`, `llms-full.txt`,
   `robots.txt`), run the six-check finish gate on the rendered page
   (5 widths, WCAG AA, axe-core, real-details-only, kit-tokens-only,
   banned-defaults-absent), run the Sniper self-audit (zero core
   failures) and the seo-gaps re-scan — the rebuild must score at or
   above the baseline, re-audit the delivered page with the 6-Lever
   Obsession Audit — total at or above the original's 6-Lever
   baseline, TRY and CHOOSE each at or above 6 (social lane: total at
   or above the absolute 36/60 bar, TRY and CHOOSE each at or above
   6) — fixing and re-running until every required
   check in ALL THREE gates passes, complete the agent
   handoff (per-rebuild `BUILD-PROMPT.md` from
   `templates/per-rebuild-BUILD-PROMPT.template.md`, filled from this
   rebuild's record only + "Take it to your agent" section + downloadable
   package), publish the delivery page (slider first, then the rebuild,
   then the record — companion files reachable beside it) on the owner's
   static host / temp lane (or the engine's Cloudflare Pages deploy),
   and write back via `recordRebuildResult`. Read back: status `ready`,
   `deliveryUrl` returns 200, verify score + all three gate records match
   the page.
5. Verify the delivery page live: slider images load, companion files
   return 200 at `<delivery-root>/sitemap.xml` etc., the handoff
   prompt block contains this rebuild's real brief/provenance values,
   the package downloads and unzips to the expected files.

## Step 9 — Closing setup report

Report to the owner, in one sitting:

- What was built + where it lives (Space URL / entry point).
- The first-win read-back: brief + delivery URL + verify score.
- Skills: have / installed now / missing-with-fallback.
- Keys: connected + verified / skipped / unverified-with-reason.
- The backstop cron's registered state (30m, per Step 2).
- Anything labeled Unverified (from README § Unverified, plus anything
  this run could not verify).
- The one next action for the owner, in one sentence.

Then STOP. The on-ramp (bridge code → connect → keys via secure entry)
is offered once, after this first win, and never before it — see README
§ The on-ramp. Do not start the Whop product, the store card, or the
landing page: those are separate outward stages owned by other workers.
