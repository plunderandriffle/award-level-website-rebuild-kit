# SCHEMA — Award-Level Website Rebuild

Structure only — no rows travel in this kit. The live Space's rows (3
rebuild requests, their jobs) stay with the owner. A rebuild starts from
empty tables.

Source of truth: `source/server/src/schema.ts` + `source/drizzle/0001`–`0003`.
Apply the migrations in order; the field shapes below are the Drizzle
definitions restated for the builder.

## `rebuild_requests`

One row per rebuild request, created by `submitRebuild`.

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `site_url` | TEXT NOT NULL | Normalized to a full URL (scheme added if missing; must contain a dot). |
| `niche` | TEXT NOT NULL | Free text, e.g. "roofing", "marketing platform for SMB owners". |
| `status` | TEXT NOT NULL, default `'brief-pending'` | `brief-pending` → `brief-ready` → `approved` → `rebuilding` → `ready`; also `failed`, `rejected`. |
| `capture_json` | TEXT (nullable) | JSON: `{ summary, sections: [{ name, heading, notes }] (max 40), palette: ["#hex", …] (max 20), stackNotes }` — the member site's band map, from the fetched page only. |
| `references_json` | TEXT (nullable) | JSON: exactly 3 × `{ title, url, sourceUrl, palette, stack, awards, notes }` — Awwwards winners, each verified live. |
| `brief_text` | TEXT (nullable) | The full cited design brief (markdown ok, max 30,000 chars). |
| `design_engine_json` | TEXT (nullable) — migration 0003 | JSON: `{ contractPath, contractVersion, tradeSheet, palette: [{ token, hex, role }] (1–24), displayType, bodyType, heroPattern, critiqueNotes }`. `contractPath` must name the real Design Engine contract. Pre-wiring briefs have this null and the UI shows a provenance note instead. |
| `finish_gate_json` | TEXT (nullable) — migration 0003 | JSON: `{ contractPath, contractVersion, tradeSheet, kitComponents: […] (max 40), checks: [{ id, label, status: "pass" \| "fail", detail }] }`. All six required checks must be `pass` or the server refuses the delivery. |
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
three requests (plunderandriffle.com delivered at verify 92; one
brief-ready; one approved roofing brief) are the *proof* the design
works, not seed data — they are not copied into the kit, and no member
row, lead, or history ever travels.
