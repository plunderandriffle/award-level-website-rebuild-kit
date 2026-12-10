# SCHEMA — Award-Level Website Rebuild

Structure only — no rows travel in this kit. The live Space's rows
(rebuild requests and their jobs) stay with the owner. A rebuild starts
from empty tables.

Source of truth: `source/server/src/schema.ts` + `source/drizzle/0001`–`0006`.
Apply the migrations in order; the field shapes below are the Drizzle
definitions restated for the builder.

## `rebuild_requests`

One row per rebuild request, created by `submitRebuild` (website lane)
or `submitSocialBuild` (no-website / social lane).

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `site_url` | TEXT NOT NULL | Website lane: normalized to a full URL (scheme added if missing; must contain a dot). Social lane: the primary social profile URL (Instagram first, else Facebook, else Google). |
| `niche` | TEXT NOT NULL | Free text, e.g. "roofing", "marketing platform for SMB owners", "food truck". |
| `source_type` | TEXT NOT NULL, default `'website'` — migration 0005 | `'website'` \| `'social'`. Which lane created the request; the SEO gate and the 6-Lever gate read it (baseline vs absolute bar). |
| `business_name` | TEXT (nullable) — migration 0005 | Social lane: the business's name as submitted. |
| `instagram_url` | TEXT (nullable) — migration 0005 | Social lane: normalized Instagram URL (link or @handle accepted at submit). |
| `facebook_url` | TEXT (nullable) — migration 0005 | Social lane: normalized Facebook URL (link or page name accepted at submit). At least one of `instagram_url` / `facebook_url` must be set on a social row — enforced at submit. |
| `google_url` | TEXT (nullable) — migration 0005 | Social lane: optional Google Business / Maps link. |
| `location` | TEXT (nullable) — migration 0005 | Social lane: city / location as submitted. |
| `business_notes` | TEXT (nullable) — migration 0005 | Social lane: the submitter's highlights / notes (max 2000 chars). |
| `status` | TEXT NOT NULL, default `'brief-pending'` | `brief-pending` → `brief-ready` → `approved` → `rebuilding` → `ready`; also `failed`, `rejected`. |
| `capture_json` | TEXT (nullable) | JSON: `{ summary, sections: [{ name, heading, notes }] (max 40), palette: ["#hex", …] (max 20), stackNotes }` — the member site's band map, from the fetched page only. |
| `references_json` | TEXT (nullable) | JSON: exactly 3 × `{ title, url, sourceUrl, palette, stack, awards, notes }` — Awwwards winners, each verified live. |
| `brief_text` | TEXT (nullable) | The full cited design brief (markdown ok, max 30,000 chars). |
| `design_engine_json` | TEXT (nullable) — migration 0003 | JSON: `{ contractPath, contractVersion, tradeSheet, palette: [{ token, hex, role }] (1–24), displayType, bodyType, heroPattern, critiqueNotes }`. `contractPath` must name the real Design Engine contract. Pre-wiring briefs have this null and the UI shows a provenance note instead. |
| `finish_gate_json` | TEXT (nullable) — migration 0003 | JSON: `{ contractPath, contractVersion, tradeSheet, kitComponents: […] (max 40), checks: [{ id, label, status: "pass" \| "fail", detail }] }`. All six required checks must be `pass` or the server refuses the delivery. |
| `seo_baseline_json` | TEXT (nullable) — migration 0004 | JSON: `{ scanner, scannedUrl, score, grade, categoryScores: { technical, content, aiReadiness, local, performance }, checksSummary: { passed, warned, failed, measured }, limited, topGaps: […] }` — the original site's baseline from the house seo-gaps scanner, recorded by `recordBriefResult`. Website lane: required (a null baseline is refused). Social lane: null — there is no site to scan. Pre-wiring briefs have this null and the UI says so honestly. |
| `seo_gate_json` | TEXT (nullable) — migration 0004 | JSON: `{ buildEngine, scanner, originalScore, rebuildScore, rebuildGrade, categoryScores, companionFiles: { sitemapXml, llmsTxt, llmsFullTxt, robotsTxt }, schemaTypes: […], coreFailures: […], checks: […] }` — the delivery SEO gate record written by `recordRebuildResult`. The server refuses delivery when the rebuild score is below the baseline (website lane) or below the absolute 80 bar (social lane), any companion file or required schema is missing, the Sniper self-audit has core failures, or any required SEO check fails. |
| `lever_baseline_json` | TEXT (nullable) — migration 0006 | JSON: `{ method, auditedUrl, oneAction, levers: { try, choose, want, return, stay, show } — each { score (1–10), evidence, leak, fix }, total (6–60) }` — the original site's baseline from the 6-Lever Obsession Audit, recorded by `recordBriefResult`. Website lane: required (a null baseline, a method not naming the 6-Lever Obsession Audit, or a total that is not the sum of the six scores is refused). Social lane: null — there is no page to audit. Pre-wiring briefs have this null and the UI says so honestly. |
| `lever_gate_json` | TEXT (nullable) — migration 0006 | JSON: `{ method, auditedUrl, originalTotal, levers: { try, choose, want, return, stay, show } — each { score, evidence, leak, fix }, total, fixes: [{ lever, leak, fix }] }` — the delivery 6-Lever gate record written by `recordRebuildResult` (required there). The server refuses delivery when the total is below the recorded baseline (website lane) or below the absolute 36/60 bar (social lane, `originalTotal` reporting the bar), the total is not the sum of the six scores, TRY or CHOOSE is under 6, or any lever under 6 carries no concrete fix; every refusal ends with the ranked fix list. |
| `approved_at` | INTEGER (ms timestamp, nullable) | Set by `approveBrief`. |
| `approval_note` | TEXT (nullable) | Member's note on approval. |
| `rejected_at` | INTEGER (ms timestamp, nullable) | Set by `rejectBrief`. |
| `rejection_reason` | TEXT (nullable) | |
| `delivery_url` | TEXT (nullable) | The delivered review page URL. |
| `verify_score` | INTEGER (nullable) | 0–100, scored against the brief + contract. |
| `verify_notes` | TEXT (nullable) | What passed, what fell short, page expiry. |
| `failure_reason` | TEXT (nullable) | The real failure reason, surfaced in the UI. |
| `created_at` / `updated_at` | INTEGER NOT NULL (ms timestamps) | |

## `jobs`

One row per brief/rebuild job. Dedup is law: one queued/claimed job per
request per kind.

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `rebuild_id` | INTEGER NOT NULL | FK to `rebuild_requests.id` (no DB-level FK; enforced by the actions). |
| `type` | TEXT NOT NULL | `brief` \| `rebuild`. |
| `status` | TEXT NOT NULL, default `'queued'` | `queued` → `claimed` → `done` / `failed`. |
| `created_at` | INTEGER NOT NULL (ms timestamp) | |
| `claimed_at` | INTEGER (nullable, ms timestamp) | |
| `completed_at` | INTEGER (nullable, ms timestamp) | |
| `failure_reason` | TEXT (nullable) | |

## Seed data

**None.** A fresh install starts with empty tables. The house Space's
requests (plunderandriffle.com delivered at verify 92; a delivered
roofing rebuild; briefs in flight) are the *proof* the design
works, not seed data — they are not copied into the kit, and no member
row, lead, or history ever travels.
