import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

const captureSection = z.object({
  name: z.string().min(1).max(200),
  heading: z.string().max(500).default(""),
  notes: z.string().max(1000).default(""),
});

const captureShape = z.object({
  summary: z.string().max(3000).default(""),
  sections: z.array(captureSection).max(40).default([]),
  palette: z.array(z.string().max(40)).max(20).default([]),
  stackNotes: z.string().max(3000).default(""),
});

const referenceShape = z.object({
  title: z.string().min(1).max(300),
  url: z.string().max(2000),
  sourceUrl: z.string().max(2000),
  palette: z.array(z.string().max(40)).max(20).default([]),
  stack: z.string().max(2000).default(""),
  awards: z.string().max(2000).default(""),
  notes: z.string().max(2000).default(""),
});

// ---------------------------------------------------------------------------
// Design Engine wiring
//
// The Design Engine lives at ~/workspace/design-engine/ (master contract
// DESIGN.md, kit/tokens.css + kit/components.css + kit/PATTERNS.md, trade
// bank trades/INDEX.md + one sheet per trade). The executor must actually
// read those files; the write-backs below carry structured provenance so
// the server can prove it happened, and recordRebuildResult refuses any
// delivery whose finish gate is missing a required check or has a failure.
// ---------------------------------------------------------------------------

const DESIGN_ENGINE_CONTRACT_PATH = "~/workspace/design-engine/DESIGN.md";

const designTokenShape = z.object({
  token: z.string().min(1).max(80),
  hex: z.string().min(1).max(20),
  role: z.string().max(300).default(""),
});

const designEngineShape = z.object({
  contractPath: z.string().min(1).max(300),
  contractVersion: z.string().min(1).max(200),
  tradeSheet: z.string().max(300).default(""),
  palette: z.array(designTokenShape).min(1).max(24),
  displayType: z.string().max(200).default(""),
  bodyType: z.string().max(200).default(""),
  heroPattern: z.string().max(600).default(""),
  critiqueNotes: z.string().min(1).max(4000),
});

const gateCheckShape = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(200),
  status: z.enum(["pass", "fail"]),
  detail: z.string().max(1000).default(""),
});

const finishGateShape = z.object({
  contractPath: z.string().min(1).max(300),
  contractVersion: z.string().min(1).max(200),
  tradeSheet: z.string().max(300).default(""),
  kitComponents: z.array(z.string().min(1).max(120)).max(40).default([]),
  checks: z.array(gateCheckShape).min(1).max(30),
});

// The Design Engine finish gate (design-engine skill §5 + kit mandates).
// Every one of these must be present with status "pass" or the server
// refuses the delivery — the gate blocks, it does not advise.
const REQUIRED_GATE_CHECKS: { id: string; label: string }[] = [
  { id: "five-width-render", label: "Rendered screenshots inspected at 360 / 768 / 1024 / 1440 / 1920 — no overflow, drift, clipped text, or broken images" },
  { id: "wcag-aa-contrast", label: "WCAG AA contrast on every text element" },
  { id: "axe-core-clean", label: "axe-core run — zero critical violations" },
  { id: "real-details-only", label: "No placeholder text or invented details — every number, name, price, and hour traces to the member's real captured site" },
  { id: "kit-tokens-only", label: "Built only from kit tokens and components — no new hex values, fonts, radii, or shadows; one accent, one primary action per screen" },
  { id: "banned-defaults-absent", label: "Banned defaults absent — no gradients, glow, pink/purple, retired Ink skin, generic cream-serif, or identical SaaS card grids" },
];

type DesignEngine = z.infer<typeof designEngineShape>;
type FinishGate = z.infer<typeof finishGateShape>;

function checkContractPath(contractPath: string): void {
  if (!contractPath.includes("design-engine") || !contractPath.endsWith("DESIGN.md")) {
    throw new Error(`Design Engine provenance refused: contractPath must name the real master contract you actually read (${DESIGN_ENGINE_CONTRACT_PATH}).`);
  }
}

const requestSummaryShape = z.object({
  id: z.number(),
  siteUrl: z.string(),
  niche: z.string(),
  status: z.string(),
  verifyScore: z.number().nullable(),
  deliveryUrl: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

const requestDetailShape = z.object({
  id: z.number(),
  siteUrl: z.string(),
  niche: z.string(),
  status: z.string(),
  capture: captureShape.nullable(),
  references: z.array(referenceShape),
  briefText: z.string().nullable(),
  designEngine: designEngineShape.nullable(),
  finishGate: finishGateShape.nullable(),
  approved_at: z.string().nullable(),
  approvalNote: z.string().nullable(),
  rejected_at: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  deliveryUrl: z.string().nullable(),
  verifyScore: z.number().nullable(),
  verifyNotes: z.string().nullable(),
  failureReason: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

type Capture = z.infer<typeof captureShape>;
type Reference = z.infer<typeof referenceShape>;

function parseDesignEngine(raw: string | null): DesignEngine | null {
  if (!raw) return null;
  try {
    const parsed = designEngineShape.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
function parseFinishGate(raw: string | null): FinishGate | null {
  if (!raw) return null;
  try {
    const parsed = finishGateShape.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

function parseCapture(raw: string | null): Capture | null {
  if (!raw) return null;
  try {
    const parsed = captureShape.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
function parseReferences(raw: string | null): Reference[] {
  if (!raw) return [];
  try {
    const parsed = z.array(referenceShape).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch { return []; }
}

function toSummary(row: typeof schema.rebuildRequests.$inferSelect) {
  return {
    id: row.id,
    siteUrl: row.siteUrl,
    niche: row.niche,
    status: row.status,
    verifyScore: row.verifyScore ?? null,
    deliveryUrl: row.deliveryUrl ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}
function toDetail(row: typeof schema.rebuildRequests.$inferSelect) {
  return {
    id: row.id,
    siteUrl: row.siteUrl,
    niche: row.niche,
    status: row.status,
    capture: parseCapture(row.captureJson),
    references: parseReferences(row.referencesJson),
    briefText: row.briefText ?? null,
    designEngine: parseDesignEngine(row.designEngineJson),
    finishGate: parseFinishGate(row.finishGateJson),
    approved_at: row.approvedAt ? row.approvedAt.toISOString() : null,
    approvalNote: row.approvalNote ?? null,
    rejected_at: row.rejectedAt ? row.rejectedAt.toISOString() : null,
    rejectionReason: row.rejectionReason ?? null,
    deliveryUrl: row.deliveryUrl ?? null,
    verifyScore: row.verifyScore ?? null,
    verifyNotes: row.verifyNotes ?? null,
    failureReason: row.failureReason ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function normalizeUrl(input: string): string | null {
  const t = input.trim();
  if (!t) return null;
  const withProto = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Executor dispatch
// ---------------------------------------------------------------------------

function briefAssignment(req: typeof schema.rebuildRequests.$inferSelect, jobId: number): string {
  return [
    `You are the executor for the Award-Level Website Rebuild Space (slug: award-level-website-rebuild). Work quietly; send no chat report. Write results back ONLY through this Space's published actions (use artifact.invoke_action with slug "award-level-website-rebuild").`,
    ``,
    `BRIEF JOB #${jobId} — RebuildRequest #${req.id}`,
    `Member site: ${req.siteUrl}`,
    `Niche: ${req.niche}`,
    ``,
    `Do these four things, from real sources only — never invent palette, stack, awards, or site content:`,
    `1. CAPTURE the member site. Fetch it with the crawl-first tool: python3 ~/workspace/tools/crawl-first/crawl_first_fetch.py ${req.siteUrl} (fall back to browser fetch if crawl fails). Build a band map: the page's sections in order, each with its name, its actual heading text, and short notes. Extract the real colour palette (hex values actually used / visible on the site) and stack notes (framework, CMS, fonts, libraries — only what you can actually observe; say "not observable" for anything you cannot see).`,
    `2. SHORTLIST exactly 3 real Awwwards winners in or near the niche "${req.niche}". Search Awwwards (awwwards.com) for winning sites in this niche. For each: title, its live URL, a source citation URL (the Awwwards page or another real page that proves the award), its design DNA — palette (real hex / colour names from that site), stack (observed tech/approach), and awards (the exact Awwwards honours it holds, e.g. Site of the Day / Honorable Mention, with dates only if the source states them). If you cannot verify an award, leave that detail honest — never fabricate an honour.`,
    `3. LOAD THE DESIGN ENGINE — actually read these files; do not work from memory or from this summary:`,
    `   - Master contract: ~/workspace/design-engine/DESIGN.md`,
    `   - Kit tokens: ~/workspace/design-engine/kit/tokens.css · components: ~/workspace/design-engine/kit/components.css · patterns: ~/workspace/design-engine/kit/PATTERNS.md`,
    `   - Trade bank index: ~/workspace/design-engine/trades/INDEX.md — then open the ONE sheet that covers the niche "${req.niche}" and read that sheet file in full.`,
    `   The member's site is a CLIENT site in Design Engine terms: palette, type pairing, and hero pattern come from that trade sheet + the member's own captured record — never P&R green by default. The master contract's discipline always applies: tokens only, one accent, kit components only, real details only. If no trade sheet covers this niche, record tradeSheet as "" in the provenance and work from the master contract's discipline alone, saying so in the brief. There is no opt-out from the contract.`,
    `   TWO-PASS CRITIQUE (mandatory, recorded): Pass 1 — plan tokens, type pairing, and hero from the trade sheet and the member's real world (their trade, materials, vernacular, real photos). Pass 2 — critique that plan against the contract's banned AI defaults (generic cream #F4F1EA + any-serif + terracotta, near-black + acid green, broadsheet hairlines, identical SaaS card grids, eyebrows without the dash rule, pink/purple gradients, glow, the retired Ink skin) and record what you changed and why in designEngine.critiqueNotes.`,
    `4. WRITE a cited design brief for redesigning the member's site, built from the Design Engine files you read in step 3. The brief is INSPIRATION ONLY: an ORIGINAL redesign direction inspired by the references — never a copy of any winner's design, layout, copy, or assets. Cite each reference inside the brief where its DNA informs a decision. Cover: positioning, palette (named Design Engine tokens — token name + hex + role, drawn from the trade sheet / kit tokens; no invented hex values), typography (the sheet's display + body pairing), layout bands (mapped to the member's captured sections, built from kit patterns), motion/interaction direction, and what to keep from the member's current site.`,
    ``,
    `WRITE BACK: call recordBriefResult { rebuildId: ${req.id}, jobId: ${jobId}, capture: { summary, sections: [{name, heading, notes}], palette: ["#hex", ...], stackNotes }, references: [exactly 3 × { title, url, sourceUrl, palette, stack, awards, notes }], briefText: "<the full cited brief, markdown ok>", designEngine: { contractPath: "~/workspace/design-engine/DESIGN.md", contractVersion: "<the contract's codification line you read, e.g. Warm skin — codified 2026-12-05>", tradeSheet: "<trades/<sheet>.md, or empty string if no sheet covers this niche>", palette: [{ token: "<token name>", hex: "<hex>", role: "<role>" }, ...], displayType: "<display typeface from the sheet>", bodyType: "<body typeface from the sheet>", heroPattern: "<the sheet's hero pattern in one line>", critiqueNotes: "<your two-pass critique record: the raw plan, what the critique rejected or changed, and why>" } }. The server refuses a brief whose provenance does not name the real contract file.`,
    `On any hard failure (site unreachable, no verifiable Awwwards winners in the niche), call recordJobFailure { jobId: ${jobId}, rebuildId: ${req.id}, reason: "<the real reason>" } — never invent a capture, a reference, or an award.`,
    ``,
    `HARD RULES: Inspiration only — never copy a winner's design and never republish Awwwards screenshots or assets (Awwwards content remains its creators' property; Awwwards terms reserve commercial use). Nothing is published, posted, or sent from this Space. No keys, endpoints, or prices in any write-back.`,
  ].join("\n");
}

function rebuildAssignment(req: typeof schema.rebuildRequests.$inferSelect, jobId: number): string {
  return [
    `You are the executor for the Award-Level Website Rebuild Space (slug: award-level-website-rebuild). Work quietly; send no chat report. Write results back ONLY through this Space's published actions (use artifact.invoke_action with slug "award-level-website-rebuild").`,
    ``,
    `REBUILD JOB #${jobId} — RebuildRequest #${req.id} (brief APPROVED by the member — the server has verified this; never rebuild an unapproved brief)`,
    `Member site: ${req.siteUrl}`,
    `Niche: ${req.niche}`,
    `Approved brief:`,
    req.briefText ?? "(see getRebuild for the full record)",
    ``,
    `DESIGN ENGINE — BUILD ONLY FROM THE KIT. Before building, re-read the actual files (never from memory): ~/workspace/design-engine/DESIGN.md, ~/workspace/design-engine/kit/tokens.css, ~/workspace/design-engine/kit/components.css, ~/workspace/design-engine/kit/PATTERNS.md, and the trade sheet recorded in the brief's Design Engine provenance (getRebuild returns it as designEngine.tradeSheet). Build only from kit components and kit tokens: no new hex values, fonts, radii, or shadows in the page; one accent; one primary action per screen; Lucide SVG icons only, never emoji as icons.`,
    `Build the finished redesign as an ORIGINAL page that follows the approved brief. Use the member's real business facts from their captured site — never invent services, prices, testimonials, or claims their site does not make. The design is inspired by the shortlisted references, never a copy of any winner's design, layout, copy, or assets.`,
    `Deliver the redesign as a review page the member can open (a temp publish is fine — house temp pages last 7 days; say the expiry in your verify notes). Nothing goes live on the member's own domain — this is a review page only, nothing is published, posted, or sent on their behalf.`,
    `FINISH GATE — RUN IT BEFORE WRITING BACK; IT BLOCKS DELIVERY. Screenshot the ACTUAL delivered page at 360 / 768 / 1024 / 1440 / 1920 and judge the screenshots, not the code: no placeholder text, no invented details (every number, name, price, hour traces to the member's captured site), WCAG AA contrast on every text element, no overflow, column drift, clipped text, or broken images. Run axe-core against the delivered page and record its result. Also score the page honestly 0–100 against the brief + the contract, with concrete verify notes (what passed, what fell short).`,
    `The server REFUSES recordRebuildResult unless finishGate carries EVERY required check below with status "pass" and a concrete detail note:`,
    ...REQUIRED_GATE_CHECKS.map((c) => `   - id "${c.id}": ${c.label}`),
    `If any check fails, fix the page and re-run the gate — never write back a failing or partial gate, and never soften a fail into a pass.`,
    ``,
    `WRITE BACK: call recordRebuildResult { rebuildId: ${req.id}, jobId: ${jobId}, deliveryUrl: "<the review page URL>", verifyScore: <0-100 integer>, verifyNotes: "<what you verified, including the page expiry>", finishGate: { contractPath: "~/workspace/design-engine/DESIGN.md", contractVersion: "<the contract's codification line>", tradeSheet: "<the sheet you built from>", kitComponents: ["<kit component / pattern names you actually used, e.g. .btn .btn-primary, .card, .win-card>", ...], checks: [{ id: "<required check id>", label: "<check label>", status: "pass", detail: "<what you actually observed>" }, ...] } }.`,
    `On any hard failure, call recordJobFailure { jobId: ${jobId}, rebuildId: ${req.id}, reason: "<the real reason>" } — never invent a delivery URL or a score.`,
    ``,
    `HARD RULES: Original redesign only. No Awwwards screenshots or assets. Nothing published to the member's live site. No keys, endpoints, or prices in any write-back.`,
  ].join("\n");
}

async function dispatchBrief(ctx: Ctx, req: typeof schema.rebuildRequests.$inferSelect, jobId: number): Promise<boolean> {
  try {
    const r = await ctx.agent.spawnTask(briefAssignment(req, jobId), {
      expectsAction: "recordBriefResult",
      dedupeKey: `award-rebuild-brief-${req.id}`,
    });
    return r.ok;
  } catch { return false; }
}
async function dispatchRebuild(ctx: Ctx, req: typeof schema.rebuildRequests.$inferSelect, jobId: number): Promise<boolean> {
  try {
    const r = await ctx.agent.spawnTask(rebuildAssignment(req, jobId), {
      expectsAction: "recordRebuildResult",
      dedupeKey: `award-rebuild-rebuild-${req.id}`,
    });
    return r.ok;
  } catch { return false; }
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

const okTrue = z.object({ ok: z.literal(true) });
const approveResponse = z.object({ ok: z.literal(true), dispatched: z.boolean() });

export const Actions = {
  getStudio: defineAction({
    description: "Returns the studio overview: stat counts and every rebuild request, newest first.",
    request: z.object({}),
    response: z.object({
      stats: z.object({
        total: z.number(),
        awaitingApproval: z.number(),
        inProgress: z.number(),
        delivered: z.number(),
      }),
      requests: z.array(requestSummaryShape),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.rebuildRequests).orderBy(desc(schema.rebuildRequests.id));
      return {
        stats: {
          total: rows.length,
          awaitingApproval: rows.filter((r) => r.status === "brief-ready").length,
          inProgress: rows.filter((r) => ["brief-pending", "approved", "rebuilding"].includes(r.status)).length,
          delivered: rows.filter((r) => r.status === "ready").length,
        },
        requests: rows.map(toSummary),
      };
    },
  }),

  submitRebuild: defineAction({
    description: "Submits a website URL and niche for an award-level rebuild; queues the brief job and dispatches the executor immediately.",
    request: z.object({
      siteUrl: z.string().trim().min(3).max(2000),
      niche: z.string().trim().min(2).max(200),
    }),
    response: z.object({ id: z.number(), dispatched: z.boolean() }),
    async handler(ctx, args) {
      const url = normalizeUrl(args.siteUrl);
      if (!url) throw new Error("That doesn't look like a valid website URL — include the domain, e.g. yoursite.com.");
      const db = ctx.db<typeof schema>();
      const now = new Date();
      const inserted = await db.insert(schema.rebuildRequests).values({
        siteUrl: url, niche: args.niche.trim(), status: "brief-pending", createdAt: now, updatedAt: now,
      }).returning({ id: schema.rebuildRequests.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not create the rebuild request.");
      const jobRows = await db.insert(schema.jobs).values({
        rebuildId: row.id, type: "brief", status: "queued", createdAt: now,
      }).returning({ id: schema.jobs.id });
      const job = jobRows[0];
      const full = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, row.id)))[0];
      let dispatched = false;
      if (full && job) dispatched = await dispatchBrief(ctx, full, job.id);
      ctx.invalidateQueries();
      return { id: row.id, dispatched };
    },
  }),

  getRebuild: defineAction({
    description: "Returns one rebuild request in full: capture, references, brief, approval, and delivery.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ request: requestDetailShape.nullable() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.id)))[0];
      return { request: row ? toDetail(row) : null };
    },
  }),

  approveBrief: defineAction({
    description: "Approves a ready brief — the only way a rebuild starts — and dispatches the rebuild executor.",
    request: z.object({ id: z.number().int().positive(), note: z.string().trim().max(1000).default("") }),
    response: approveResponse,
    async handler(ctx, args): Promise<z.infer<typeof approveResponse>> {
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.id)))[0];
      if (!row) throw new Error("Rebuild request not found.");
      if (row.status !== "brief-ready") throw new Error(`This brief can't be approved from its current state (${row.status}). Only a ready brief can be approved.`);
      const now = new Date();
      await db.update(schema.rebuildRequests).set({
        status: "approved", approvedAt: now, approvalNote: args.note || null, updatedAt: now,
      }).where(eq(schema.rebuildRequests.id, args.id));
      const jobRows = await db.insert(schema.jobs).values({
        rebuildId: args.id, type: "rebuild", status: "queued", createdAt: now,
      }).returning({ id: schema.jobs.id });
      const job = jobRows[0];
      const full = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.id)))[0];
      let dispatched = false;
      if (full && job) dispatched = await dispatchRebuild(ctx, full, job.id);
      ctx.invalidateQueries();
      return { ok: true as const, dispatched };
    },
  }),

  rejectBrief: defineAction({
    description: "Rejects a ready brief so no rebuild is built from it.",
    request: z.object({ id: z.number().int().positive(), reason: z.string().trim().max(1000).default("") }),
    response: okTrue,
    async handler(ctx, args): Promise<z.infer<typeof okTrue>> {
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.id)))[0];
      if (!row) throw new Error("Rebuild request not found.");
      if (row.status !== "brief-ready") throw new Error(`Only a ready brief can be rejected (current state: ${row.status}).`);
      const now = new Date();
      await db.update(schema.rebuildRequests).set({
        status: "rejected", rejectedAt: now, rejectionReason: args.reason || null, updatedAt: now,
      }).where(eq(schema.rebuildRequests.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  removeRebuild: defineAction({
    description: "Removes a rebuild request and its jobs from the studio.",
    request: z.object({ id: z.number().int().positive() }),
    response: okTrue,
    async handler(ctx, args): Promise<z.infer<typeof okTrue>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.jobs).where(eq(schema.jobs.rebuildId, args.id));
      await db.delete(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  // -------------------------------------------------------------------------
  // Executor actions
  // -------------------------------------------------------------------------

  claimNextJob: defineAction({
    description: "Executor lane: claims the oldest queued job (brief or rebuild) and returns it with its rebuild request.",
    request: z.object({}),
    response: z.object({
      job: z.object({
        id: z.number(), rebuildId: z.number(), type: z.string(),
        request: requestDetailShape,
      }).nullable(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const queued = await db.select().from(schema.jobs)
        .where(eq(schema.jobs.status, "queued"))
        .orderBy(asc(schema.jobs.id)).limit(1);
      const job = queued[0];
      if (!job) return { job: null };
      // Gate: a rebuild job may only be claimed for an approved brief.
      const req = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, job.rebuildId)))[0];
      if (!req) {
        await db.update(schema.jobs).set({ status: "failed", failureReason: "Rebuild request no longer exists.", completedAt: new Date() }).where(eq(schema.jobs.id, job.id));
        return { job: null };
      }
      if (job.type === "rebuild" && !["approved", "rebuilding"].includes(req.status)) {
        await db.update(schema.jobs).set({ status: "failed", failureReason: `Rebuild refused: brief is not approved (status ${req.status}).`, completedAt: new Date() }).where(eq(schema.jobs.id, job.id));
        throw new Error(`Rebuild refused: brief #${req.id} is not approved (status ${req.status}). A rebuild never starts before the member approves the brief.`);
      }
      const now = new Date();
      await db.update(schema.jobs).set({ status: "claimed", claimedAt: now }).where(eq(schema.jobs.id, job.id));
      if (job.type === "rebuild") {
        await db.update(schema.rebuildRequests).set({ status: "rebuilding", updatedAt: now }).where(eq(schema.rebuildRequests.id, req.id));
      }
      const fresh = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, job.rebuildId)))[0];
      ctx.invalidateQueries();
      return { job: { id: job.id, rebuildId: job.rebuildId, type: job.type, request: toDetail(fresh ?? req) } };
    },
  }),

  recordBriefResult: defineAction({
    description: "Executor write-back: stores the site capture, the 3 shortlisted Awwwards references, the cited brief, and its Design Engine provenance (contract, trade sheet, token palette, two-pass critique); moves the request to brief-ready. Refuses provenance that does not name the real Design Engine contract.",
    request: z.object({
      rebuildId: z.number().int().positive(),
      jobId: z.number().int().positive(),
      capture: captureShape,
      references: z.array(referenceShape).length(3),
      briefText: z.string().trim().min(20).max(30000),
      designEngine: designEngineShape,
    }),
    response: okTrue,
    async handler(ctx, args): Promise<z.infer<typeof okTrue>> {
      checkContractPath(args.designEngine.contractPath);
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.rebuildId)))[0];
      if (!row) throw new Error("Rebuild request not found.");
      const now = new Date();
      await db.update(schema.rebuildRequests).set({
        status: "brief-ready",
        captureJson: JSON.stringify(args.capture),
        referencesJson: JSON.stringify(args.references),
        briefText: args.briefText,
        designEngineJson: JSON.stringify(args.designEngine),
        failureReason: null,
        updatedAt: now,
      }).where(eq(schema.rebuildRequests.id, args.rebuildId));
      await db.update(schema.jobs).set({ status: "done", completedAt: now }).where(eq(schema.jobs.id, args.jobId));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  recordRebuildResult: defineAction({
    description: "Executor write-back: stores the delivered redesign URL, verify score, verify notes, and the Design Engine finish-gate record. Refuses unapproved briefs, and refuses any delivery whose finish gate is missing a required check or carries a failed check — the gate blocks delivery until the page is fixed and re-verified.",
    request: z.object({
      rebuildId: z.number().int().positive(),
      jobId: z.number().int().positive(),
      deliveryUrl: z.string().trim().min(8).max(2000),
      verifyScore: z.number().int().min(0).max(100),
      verifyNotes: z.string().trim().min(1).max(5000),
      finishGate: finishGateShape,
    }),
    response: okTrue,
    async handler(ctx, args): Promise<z.infer<typeof okTrue>> {
      checkContractPath(args.finishGate.contractPath);
      const byId = new Map(args.finishGate.checks.map((c) => [c.id, c]));
      const problems: string[] = [];
      for (const req of REQUIRED_GATE_CHECKS) {
        const check = byId.get(req.id);
        if (!check) problems.push(`missing required check "${req.id}"`);
        else if (check.status !== "pass") problems.push(`check "${req.id}" did not pass (${check.detail || "no detail recorded"})`);
      }
      const otherFailures = args.finishGate.checks.filter((c) => c.status === "fail" && !REQUIRED_GATE_CHECKS.some((r) => r.id === c.id));
      for (const f of otherFailures) problems.push(`check "${f.id}" failed (${f.detail || "no detail recorded"})`);
      if (problems.length > 0) {
        throw new Error(`Finish gate not passed — delivery refused: ${problems.join("; ")}. Fix the page and re-run the gate before writing back.`);
      }
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.rebuildId)))[0];
      if (!row) throw new Error("Rebuild request not found.");
      if (!row.approvedAt) throw new Error("Rebuild refused: this brief was never approved by the member. A rebuild never starts — and never delivers — before brief approval.");
      if (!["approved", "rebuilding"].includes(row.status)) throw new Error(`Rebuild result refused from status ${row.status}.`);
      const now = new Date();
      await db.update(schema.rebuildRequests).set({
        status: "ready", deliveryUrl: args.deliveryUrl, verifyScore: args.verifyScore,
        verifyNotes: args.verifyNotes, finishGateJson: JSON.stringify(args.finishGate),
        failureReason: null, updatedAt: now,
      }).where(eq(schema.rebuildRequests.id, args.rebuildId));
      await db.update(schema.jobs).set({ status: "done", completedAt: now }).where(eq(schema.jobs.id, args.jobId));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  recordJobFailure: defineAction({
    description: "Executor write-back: marks a job failed with the real reason and surfaces it on the rebuild request.",
    request: z.object({
      jobId: z.number().int().positive(),
      rebuildId: z.number().int().positive(),
      reason: z.string().trim().min(1).max(2000),
    }),
    response: okTrue,
    async handler(ctx, args): Promise<z.infer<typeof okTrue>> {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      await db.update(schema.jobs).set({ status: "failed", failureReason: args.reason, completedAt: now }).where(eq(schema.jobs.id, args.jobId));
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.rebuildId)))[0];
      if (row && !["ready", "rejected"].includes(row.status)) {
        await db.update(schema.rebuildRequests).set({ status: "failed", failureReason: args.reason, updatedAt: now }).where(eq(schema.rebuildRequests.id, args.rebuildId));
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  drainQueue: defineAction({
    description: "Backstop sweep: re-dispatches the executor for any queued jobs (used by the 30-minute cron).",
    request: z.object({}),
    response: z.object({ queued: z.number(), dispatched: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const queued = await db.select().from(schema.jobs).where(eq(schema.jobs.status, "queued")).orderBy(asc(schema.jobs.id));
      if (queued.length === 0) return { queued: 0, dispatched: false };
      const first = queued[0];
      if (!first) return { queued: 0, dispatched: false };
      const req = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, first.rebuildId)))[0];
      if (!req) return { queued: queued.length, dispatched: false };
      const dispatched = first.type === "brief"
        ? await dispatchBrief(ctx, req, first.id)
        : await dispatchRebuild(ctx, req, first.id);
      return { queued: queued.length, dispatched };
    },
  }),
} satisfies ActionsModule;
