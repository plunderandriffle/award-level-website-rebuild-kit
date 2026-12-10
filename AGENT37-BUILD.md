# Build Award-Level Website Rebuild outside Muse — Agent37 / any-agent path

## Standing brief (load this first, verbatim rules)

You are building Award-Level Website Rebuild for its owner, on your own
instance/host — not inside Muse. You work from this kit only.

RULES THAT DO NOT BEND
- Nothing publishes, sends, or spends without the owner's explicit
  approval for that specific item. One yes is one item. Silence
  is not acceptance.
- Never invent a number, metric, testimonial, or result. Anything
  you cannot verify is labeled Unverified.
- Keys are names-only in this kit. Each value enters only through
  your platform's own secret store (instance env / secret config)
  — never chat, never a file in the repo, never a log.
- Read-back or it didn't happen: every step below closes on a
  check you can run from a shell or over HTTP. If a check fails,
  stop, report what it showed, and name the one unblocking step.

## What you are building INSTEAD of a Muse Space

A Muse Space cannot be created outside Muse — so you do not
build one. You build the equivalent, per the Lane B pattern:

- **The app/service:** a small web service + job queue on this instance
  implementing the kit's schema (`SCHEMA.md`) and actions (`ACTIONS.md`),
  exposed over the instance's HTTPS port — built from this kit's schema,
  executor definitions, and screenshots as the spec it is matched against.
  The client is the kit's `source/client/` UI, served by the service; the
  server is the kit's `source/server/` logic, ported to your runtime
  (the actions are plain request/response handlers over two tables —
  no Muse-only primitive is load-bearing).
- **Queue + write-back shape:** the service queues jobs; you (the
  agent) execute them with your own tools/connectors and write
  results back to its store — the same shape the Space uses, on
  your host.
- **The shell/panel:** there is no Muse shell here. You present
  state and results in this chat / the service's own pages. Where
  the kit's Muse path reads the member record through the P&R
  bridge, you do the same **only if** this instance is wired with
  the owner's per-member bridge token (MCP client → bridge,
  scope enforced server-side); otherwise those steps run in the
  kit's scoped/local lane and you say so plainly.

Per-piece mapping (one row per Muse-only piece of the original):

| Muse piece | What you build/use instead | Verification outside Muse |
|---|---|---|
| Space creation + hosting | The equivalent service on this instance (above): HTTP service + SQLite store from `SCHEMA.md`, UI from `source/client/` | HTTP 200 on its URL + primary flow run end to end (Step 8 of BUILD-PROMPT) |
| Space actions surface | Service endpoints / CLI commands you expose, one per action in `ACTIONS.md` (`submitRebuild`, `submitSocialBuild`, `getStudio`, `getRebuild`, `approveBrief`, `rejectBrief`, `removeRebuild`, `claimNextJob`, `recordBriefResult`, `recordRebuildResult`, `recordJobFailure`, `drainQueue`) | Run the primary action, read the result row back over HTTP / from the store |
| Hosted gateway actions | Bridge MCP tools if this instance is wired with the owner's per-member bridge token; otherwise the scoped/local lane (the member's own agent does the work, step by step) | Bridge read-back (`list_my_offers` shows the member's record), or the lane stated plainly |
| Super Muse shell | This chat + the service's own pages | State shown to the owner + read back over HTTP |
| Server-enforced approval + SEO + 6-Lever gates | Enforce the same refusals in your service code: rebuild job refused on an unapproved brief; brief write-back refused unless provenance names the real Design Engine contract, and (website lane) refused on a null / non-seo-gaps SEO baseline or a null / non-6-Lever baseline (or a 6-Lever total that is not the sum of its six scores); social submit refused with no social profile; rebuild write-back refused unless all six finish-gate checks pass AND the SEO gate passes (Website Sniper provenance, seo-gaps score at/above baseline — or at/above the absolute 80 bar for a no-website business — all four companion files, LocalBusiness + FAQPage schema, zero Sniper self-audit core failures, all required SEO checks pass) AND the 6-Lever gate passes (6-Lever Obsession Audit of the delivered page: total at/above the original's baseline — or at/above the absolute 36/60 bar for a no-website business — TRY and CHOOSE each at or above 6, every lever under 6 carrying a concrete fix, refusals ending with the ranked fix list) | Exercise each refusal path once and record the refusal (BUILD-PROMPT Step 4) |
| Instant dispatch + backstop drain | On-demand: your service dispatches the executor (you) when a submit/approve lands. Backstop: a scheduled job on this instance (cron / systemd timer / the platform's scheduler) that calls `drainQueue` — every 30m per the live Space record (re-exported 2026-12-09; the v1.0.x daily note was stale) | Submit → executor starts without waiting for the schedule; backstop job listed as registered + enabled |
| Delivery page (temp lane) | Your own static host / temp publish of choice (the house route is pr-temp, 7-day expiry — a house variant, not the only route). The page standard is the same: slider first, then the rebuild, then the record | Live page returns 200; slider images load; handoff section present |

## Capabilities you need (all generic)

shell · git · python 3 · a JS runtime (bun or node, for the client
build) · a headless browser (for the 5-width screenshots + axe-core) ·
an MCP client (only for the bridge-connected lane) · REST/HTTPS calls ·
file read/write. If one is missing on this instance, install it or stop
and report which — never substitute a guess.

## Provisioning notes (Agent37)

- One instance per owner — sessions are not a security boundary.
- Provision a Hermes instance on the owner's own Agent37 account
  and LLM route (Agent37 dashboard/API, or the house `a37llm
  provision` route when the house provisions it — born on the
  owner's LLM, never a bare managed instance), Hermes config
  applied + read back, context compression cap set (house
  standard: 200k) and verified in the config read-back.
- This brief is the instance's first instruction (the gateway has
  no system-prompt field — prepend it to the first turn) and its
  hash is recorded by the giver; later edits are new versions.
- Keys the build needs live in the instance's own store only
  (see KEYS.md — names and routes; values never travel in this
  kit).

## Build checklist (from the kit's BUILD-PROMPT, in order)

0. **Onboarding Audit** — run the kit's ONBOARDING-AUDIT.md as
   written (skills have/missing/fallback, keys
   connected/skipped/unverified), with one substitution: where
   it names Muse's secure entry, use this platform's secret
   store (the rule — values never in chat/files — is identical).
   "Skills" here = this kit's bundled instruction folders: load
   each SKILL.md as instructions in your own format and verify
   you can follow it. End with the setup report; wait for the
   owner's go.
1. **Lay down the source** (BUILD-PROMPT Step 2) — `source/` + vendored
   SDK; `space.json` carries the one backstop interval (30m, live).
   Verification: dependency install completes; `space.json` carries one
   interval.
2. **Data model** (Step 3) — apply the six migrations; verify both
   tables exist and accept a test insert + delete.
3. **Actions as service endpoints** (Step 4) — port the 12 actions to
   your runtime with the same refusal gates (approval, Design Engine
   provenance, SEO baseline/gate, 6-Lever baseline/gate,
   social-submit); verify the typecheck /
   lint equivalent is clean and each refusal path refuses once.
4. **Client** (Step 5) — serve `source/client/`; verify the bundle
   builds and the home view renders over HTTP.
5. **Executor + backstop** (Step 6) — queue + write-back shape on this
   host; instant dispatch on submit/approve; scheduled `drainQueue`
   backstop registered. Verification: a queued brief job is claimed and
   worked to a write-back; the backstop is listed as registered.
6. **Design Engine wiring** (Step 7) — read the real contract + kit +
   trade sheet files; confirm the client theme tokens match the kit
   verbatim. Verification: file reads + a diff of theme tokens vs kit.
7. **First win** (Step 8) — run the primary flow end to end on the
   owner's own site: submit → brief (capture + BEFORE screenshot +
   seo-gaps baseline + 6-Lever baseline + 3 live-verified Awwwards winners + cited brief +
   two-pass critique) → owner approves → rebuild with the bundled
   Website Sniper engine (**no separate Website Sniper product, Space,
   or kit is needed on this path either** — the engine spec is
   `skills/website-sniper-engine/`, its keys are the Exa + Cloudflare
   rows in KEYS.md) + six-check finish gate + SEO gate + 6-Lever gate → delivery page
   (slider + rebuild + record) + per-rebuild agent handoff. Read the
   result back over HTTP and show the owner. A no-website owner runs
   the same flow via the social lane (capture from IG/FB, no baselines,
   absolute bars 80/100 SEO + 36/60 6-Lever, no slider).
8. **Per-rebuild handoff** — every delivery ships a completed
   `BUILD-PROMPT.md` generated from that rebuild's record only
   (`templates/per-rebuild-BUILD-PROMPT.template.md`), a "Take it to
   your agent" section on the delivery page (copyable prompt +
   downloadable package + the instruction verbatim: "Paste this into
   your Muse or Agent37 — it rebuilds this design on your own site."),
   and the package layout `BUILD-PROMPT.md` + `rebuild/<delivered
   files>`. A delivery is incomplete until the live page carries all
   three. No field is ever filled from memory; a missing record field
   is named as a gap.

## What this path cannot do (state honestly)

- It does not create a Muse Space, and the copy does not appear in
  anyone's Muse shell. It is the same job, on the owner's own host,
  under the same rules.
- The scoped lane has no server-enforced gates — the member's agent
  follows the runbook and the member's per-item approval instead. The
  gates are enforced in your service code where you built them (see the
  mapping table); where you did not build them, say so plainly.
- No hosted Space, no credit balance, no Whop entitlements, no Mnemos
  exist on this path unless the instance is bridge-wired — and this
  Space spends no credits in either lane.

## Report back (when done)

What was built + its URL · the first-win read-back · keys
connected/skipped (names only) · anything labeled Unverified ·
the one next action for the owner, in one sentence.
