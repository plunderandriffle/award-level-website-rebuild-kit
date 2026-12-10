# ACTIONS — Award-Level Website Rebuild

The Space's 12 actions, as implemented in `source/server/src/actions.ts`.
Member lane first, then executor lane. Shapes are the Zod definitions
restated; the source file is authoritative where they differ.

## Member lane

### `getStudio` — studio overview
- Request: `{}`.
- Response: `{ stats: { total, awaitingApproval, inProgress, delivered, newSites }, requests: [summary] }` — newest first. `newSites` counts social-lane (`sourceType: "social"`) requests.
- Summary: `{ id, siteUrl, niche, status, sourceType, businessName | null, instagramUrl | null, facebookUrl | null, googleUrl | null, location | null, verifyScore | null, originalSeoScore | null, rebuildSeoScore | null, originalLeverTotal | null, rebuildLeverTotal | null, deliveryUrl | null, created_at, updated_at }`.
- Stats: `awaitingApproval` counts `brief-ready`; `inProgress` counts
  `brief-pending` / `approved` / `rebuilding`; `delivered` counts `ready`.

### `submitRebuild` — submit a site for rebuild (website lane)
- Request: `{ siteUrl (string, 3–2000 chars), niche (string, 2–200 chars) }`.
- Response: `{ id, dispatched }`.
- Behavior: normalizes the URL (scheme added if missing; must contain a
  dot), inserts the request as `brief-pending` with `sourceType: "website"`,
  queues a `brief` job, dispatches the brief executor immediately;
  `dispatched` reports whether the dispatch landed. An invalid URL throws
  with the real reason.

### `submitSocialBuild` — submit a business with NO website (social lane)
- Request: `{ businessName (string, 2–200 chars), niche (string, 2–200 chars), instagramUrl (string, max 2000, default ""), facebookUrl (string, max 2000, default ""), googleUrl (string, max 2000, default ""), location (string, max 300, default ""), businessNotes (string, max 2000, default "") }`.
- Response: `{ id, dispatched }`.
- Behavior: for a business with no website — e.g. a food truck on
  Instagram + Facebook only. Instagram/Facebook accept a full link or an
  @handle / page name and are normalized to canonical URLs; the Google
  Business / Maps link is optional. **At least one of Instagram or
  Facebook is required** — a submission with neither is refused ("Add at
  least one social profile"). Inserts the request as `brief-pending` with
  `sourceType: "social"` and `siteUrl` set to the primary social profile,
  queues a `brief` job, dispatches the brief executor immediately.
  Capture and brief come from the social profiles (plus Google Business
  if supplied) only — never invented. There is **no SEO baseline and
  no 6-Lever baseline** for this lane; delivery is held to absolute
  bars instead — 80/100 seo-gaps and 36/60 on the 6-Lever Obsession
  Audit with TRY and CHOOSE each at or above 6 (see
  `recordRebuildResult`).

### `getRebuild` — one request in full
- Request: `{ id }`.
- Response: `{ request: detail | null }`.
- Detail: summary fields (now including `sourceType`, `businessName`,
  `instagramUrl`, `facebookUrl`, `googleUrl`, `location`,
  `originalSeoScore`, `rebuildSeoScore`) + `capture | null`,
  `references[]`, `briefText | null`, `designEngine | null`,
  `finishGate | null`, `originalSeo | null` (the SEO baseline object),
  `seoGate | null` (the delivery SEO gate record),
  `originalLevers | null` (the 6-Lever baseline object), `leverGate | null`
  (the delivery 6-Lever gate record), `businessNotes | null`,
  `approved_at | null`, `approvalNote | null`, `rejected_at | null`,
  `rejectionReason | null`, `deliveryUrl | null`, `verifyScore | null`,
  `verifyNotes | null`, `failureReason | null`, timestamps.

### `approveBrief` — approve a ready brief (the only way a rebuild starts)
- Request: `{ id, note (max 1000 chars, default "") }`.
- Response: `{ ok: true, dispatched }`.
- Behavior: throws unless the request exists and is `brief-ready`. Sets
  status `approved` + `approvedAt`, queues a `rebuild` job, dispatches
  the rebuild executor immediately.

### `rejectBrief` — reject a ready brief
- Request: `{ id, reason (max 1000 chars, default "") }`.
- Response: `{ ok: true }`.
- Behavior: throws unless the request is `brief-ready`. Sets status
  `rejected` + `rejectedAt` + `rejectionReason`. No rebuild is built from
  a rejected brief.

### `removeRebuild` — remove a request and its jobs
- Request: `{ id }`.
- Response: `{ ok: true }`.
- Behavior: deletes the request's jobs, then the request.

## Executor lane

### `claimNextJob` — claim the oldest queued job
- Request: `{}`.
- Response: `{ job: { id, rebuildId, type, request: detail } | null }`.
- Behavior: claims the oldest `queued` job (by id). **Gate:** a `rebuild`
  job may only be claimed for an `approved` / `rebuilding` brief — an
  unapproved one is marked `failed` with that reason and the call throws
  (`Rebuild refused: brief #<id> is not approved…`). A job whose request
  no longer exists is marked failed. A claimed rebuild job moves its
  request to `rebuilding`.

### `recordBriefResult` — brief write-back
- Request: `{ rebuildId, jobId, capture: { summary (max 3000), sections: [{ name, heading, notes }] (max 40), palette: ["#hex"] (max 20), stackNotes (max 3000) }, references: exactly 3 × { title, url, sourceUrl, palette, stack, awards, notes }, briefText (20–30,000 chars), designEngine: { contractPath, contractVersion, tradeSheet, palette: [{ token, hex, role }] (1–24), displayType, bodyType, heroPattern, critiqueNotes (1–4000 chars) }, originalSeo: { scanner, scannedUrl, score (0–100), grade, categoryScores: { technical, content, aiReadiness, local, performance }, checksSummary: { passed, warned, failed, measured }, limited, topGaps: […] (max 10) } | null (optional), leverBaseline: { method, auditedUrl, oneAction, levers: { try, choose, want, return, stay, show } — each { score (int 1–10), evidence (1–2000 chars), leak (1–2000 chars), fix (max 2000, default "") }, total (int 6–60) } | null (optional) }`.
- Response: `{ ok: true }`.
- Behavior: **refuses provenance that does not name the real Design
  Engine contract** (`contractPath` must contain `design-engine` and end
  in `DESIGN.md`). Stores capture / references / brief / provenance,
  sets status `brief-ready`, clears `failureReason`, marks the job done.
  **SEO baseline (v1.1.0):** for a website-lane request, `originalSeo` is
  the original site's baseline from the house **seo-gaps** scanner (the
  same scanner SEO Audit Stage runs — `scanner` must name `seo-gaps` or
  the write-back is refused, and a null baseline on a website-lane
  request is refused). For a social-lane request `originalSeo` is null —
  there is no site to scan — and the brief states the absolute 80/100
  bar instead.
  **6-Lever baseline (v1.2.0):** for a website-lane request,
  `leverBaseline` is the original site's baseline from the **6-Lever
  Obsession Audit** — the page audited as a cold, impatient first-time
  stranger: the ONE action it wants (`oneAction`), then six lever
  scores 1–10 (TRY / CHOOSE / WANT / RETURN / STAY / SHOW), each with
  measured evidence and the exact leak (rubric in `BUILD-PROMPT.md`
  Step 4). `method` must name the 6-Lever Obsession Audit (it must
  include "6-Lever") and `total` must equal the sum of the six scores,
  or the write-back is refused; a null 6-Lever baseline on a
  website-lane request is refused. For a social-lane request
  `leverBaseline` must be null — there is no page to audit — and the
  brief states the absolute 36/60 bar (TRY and CHOOSE at or above 6)
  instead; a non-null baseline on a social request is refused.

### `recordRebuildResult` — rebuild write-back
- Request: `{ rebuildId, jobId, deliveryUrl, verifyScore (0–100 int), verifyNotes (1–5000 chars), finishGate: { contractPath, contractVersion, tradeSheet, kitComponents: […] (max 40), checks: [{ id, label, status: "pass" | "fail", detail }] }, seoGate: { buildEngine, scanner, originalScore (0–100), rebuildScore (0–100), rebuildGrade, categoryScores: { technical, content, aiReadiness, local, performance }, companionFiles: { sitemapXml, llmsTxt, llmsFullTxt, robotsTxt } (booleans), schemaTypes: […] (max 30), coreFailures: […] (max 30), checks: [{ id, label, status: "pass" | "fail", detail }] (1–30) }, leverGate: { method, auditedUrl, originalTotal (int 0–60), levers: { try, choose, want, return, stay, show } — each { score (int 1–10), evidence, leak, fix }, total (int 6–60), fixes: [{ lever, leak, fix }] (max 6, default []) } }`. `leverGate` is REQUIRED — a delivery write-back without it is refused.
- Response: `{ ok: true }`.
- Behavior: **refuses unapproved briefs** (no `approvedAt`, or status
  outside `approved` / `rebuilding`) and **refuses any delivery whose
  finish gate is missing a required check or carries a failed check**.
  **SEO gate (v1.1.0) — refuses any delivery that fails it:**
  - `buildEngine` must name **Website Sniper** (the bundled build
    engine — `skills/website-sniper-engine/`) and `scanner` must name
    the house **seo-gaps** scanner; substitute provenance is refused.
  - Website lane: `rebuildScore` must be **at or above the baseline**
    recorded with the brief (and the reported `originalScore` must match
    that baseline). Social lane: `rebuildScore` must be at or above the
    **absolute bar 80**, and `originalScore` must report that bar (80),
    not an invented baseline.
  - All four companion files must be present: `sitemap.xml`, `llms.txt`,
    `llms-full.txt`, `robots.txt`.
  - `schemaTypes` must include a LocalBusiness-family type (the specific
    trade subtype — bare `Organization` never satisfies it) and
    `FAQPage`.
  - `coreFailures` (Website Sniper self-audit) must be empty.
  - Every required SEO check below must be present with status `pass`,
    and no other SEO check may carry `fail`. The eight required SEO
    checks (id — label):
    1. `seo-score-not-regressed` — seo-gaps score of the delivered rebuild is at or above the original site's baseline score
    2. `sitemap-present` — sitemap.xml shipped with the rebuild and lists the delivered page URL
    3. `schema-localbusiness` — LocalBusiness schema present with the specific trade subtype (bare Organization is not enough)
    4. `schema-faqpage` — FAQPage schema present and matching the visible FAQ word-for-word
    5. `llms-txt-present` — llms.txt shipped (business name, services, contact, FAQs)
    6. `llms-full-txt-present` — llms-full.txt shipped (full site text in markdown)
    7. `robots-ai-allowed` — robots.txt shipped and explicitly allows the AI crawlers (GPTBot, ClaudeBot, PerplexityBot, …)
    8. `sniper-self-audit-clean` — Website Sniper self-audit run over the built HTML + companion files — zero core failures
  **6-Lever gate (v1.2.0) — refuses any delivery that fails it:**
  - `method` must name the **6-Lever Obsession Audit** (it must include
    "6-Lever"); a substitute scoring method is refused. `total` must
    equal the sum of the six lever scores.
  - Website lane: `total` must be **at or above the 6-Lever baseline**
    recorded with the brief, and `originalTotal` must match that
    baseline. (A brief that predates the 6-Lever wiring has no recorded
    baseline: the executor audits the original itself and reports that
    real total as `originalTotal`.)
  - Social lane: `total` must be at or above the **absolute bar 36/60**,
    and `originalTotal` must report that bar (36), not an invented
    baseline.
  - **TRY and CHOOSE — the money levers — must each score at or above
    6.** Any lever under 6 must carry a concrete `fix` in its lever
    record.
  - Every 6-Lever refusal ends with the **ranked fix list** (Score →
    Exact Leak → Concrete Fix, highest impact first, from the gate's
    `fixes` array) so the build loop fixes and re-audits instead of
    guessing.
  The six required finish-gate checks (id — label):
  1. `five-width-render` — Rendered screenshots inspected at 360 / 768 /
     1024 / 1440 / 1920 — no overflow, drift, clipped text, or broken images
  2. `wcag-aa-contrast` — WCAG AA contrast on every text element
  3. `axe-core-clean` — axe-core run — zero critical violations
  4. `real-details-only` — No placeholder text or invented details — every
     number, name, price, and hour traces to the member's real captured site
  5. `kit-tokens-only` — Built only from kit tokens and components — no new
     hex values, fonts, radii, or shadows; one accent, one primary action
     per screen
  6. `banned-defaults-absent` — Banned defaults absent — no gradients, glow,
     pink/purple, retired Ink skin, generic cream-serif, or identical SaaS
     card grids
  On pass: sets status `ready`, stores delivery / score / notes / gate,
  marks the job done.

### `recordJobFailure` — failure write-back
- Request: `{ jobId, rebuildId, reason (1–2000 chars) }`.
- Response: `{ ok: true }`.
- Behavior: marks the job `failed` with the real reason; surfaces it on
  the request (status `failed` + `failureReason`) unless the request is
  already `ready` or `rejected`.

### `drainQueue` — backstop sweep (cron target)
- Request: `{}`.
- Response: `{ queued, dispatched }`.
- Behavior: if no queued jobs, returns `{ queued: 0, dispatched: false }`.
  Otherwise dispatches the executor for the oldest queued job (brief or
  rebuild, by type) and reports the count.
