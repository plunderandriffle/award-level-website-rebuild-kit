# ACTIONS — Award-Level Website Rebuild

The Space's 11 actions, as implemented in `source/server/src/actions.ts`.
Member lane first, then executor lane. Shapes are the Zod definitions
restated; the source file is authoritative where they differ.

## Member lane

### `getStudio` — studio overview
- Request: `{}`.
- Response: `{ stats: { total, awaitingApproval, inProgress, delivered }, requests: [summary] }` — newest first.
- Summary: `{ id, siteUrl, niche, status, verifyScore | null, deliveryUrl | null, created_at, updated_at }`.
- Stats: `awaitingApproval` counts `brief-ready`; `inProgress` counts
  `brief-pending` / `approved` / `rebuilding`; `delivered` counts `ready`.

### `submitRebuild` — submit a site for rebuild
- Request: `{ siteUrl (string, 3–2000 chars), niche (string, 2–200 chars) }`.
- Response: `{ id, dispatched }`.
- Behavior: normalizes the URL (scheme added if missing; must contain a
  dot), inserts the request as `brief-pending`, queues a `brief` job,
  dispatches the brief executor immediately; `dispatched` reports whether
  the dispatch landed. An invalid URL throws with the real reason.

### `getRebuild` — one request in full
- Request: `{ id }`.
- Response: `{ request: detail | null }`.
- Detail: summary fields + `capture | null`, `references[]`,
  `briefText | null`, `designEngine | null`, `finishGate | null`,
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
- Request: `{ rebuildId, jobId, capture: { summary (max 3000), sections: [{ name, heading, notes }] (max 40), palette: ["#hex"] (max 20), stackNotes (max 3000) }, references: exactly 3 × { title, url, sourceUrl, palette, stack, awards, notes }, briefText (20–30,000 chars), designEngine: { contractPath, contractVersion, tradeSheet, palette: [{ token, hex, role }] (1–24), displayType, bodyType, heroPattern, critiqueNotes (1–4000 chars) } }`.
- Response: `{ ok: true }`.
- Behavior: **refuses provenance that does not name the real Design
  Engine contract** (`contractPath` must contain `design-engine` and end
  in `DESIGN.md`). Stores capture / references / brief / provenance,
  sets status `brief-ready`, clears `failureReason`, marks the job done.

### `recordRebuildResult` — rebuild write-back
- Request: `{ rebuildId, jobId, deliveryUrl, verifyScore (0–100 int), verifyNotes (1–5000 chars), finishGate: { contractPath, contractVersion, tradeSheet, kitComponents: […] (max 40), checks: [{ id, label, status: "pass" | "fail", detail }] } }`.
- Response: `{ ok: true }`.
- Behavior: **refuses unapproved briefs** (no `approvedAt`, or status
  outside `approved` / `rebuilding`) and **refuses any delivery whose
  finish gate is missing a required check or carries a failed check**.
  The six required checks (id — label):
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
