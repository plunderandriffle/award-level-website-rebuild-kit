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

// ---------------------------------------------------------------------------
// SEO gate + Sniper build engine wiring (Dave's order 2026-12-09)
//
// The measuring engine is the house seo-gaps scanner — the SAME scanner SEO
// Audit Stage runs (~/workspace/custom-skills/seo-gaps/scripts/
// seo_gap_scan.py, 50 checks: Technical / Content / AI Readiness / Local /
// Performance). It is never forked or re-implemented here: the brief job
// scans the member's ORIGINAL site with it to set the baseline, and the
// rebuild job re-scans the DELIVERED page with it. The build engine is
// Website Sniper: rebuilds are built to Sniper's SEO/AEO/LLM plumbing
// standard (LocalBusiness + FAQPage schema, sitemap.xml, llms.txt,
// llms-full.txt, robots.txt allowing AI crawlers, AEO question headings +
// visible FAQ, lean fast single-file build) and must pass Sniper's
// deterministic self-audit with zero core failures. recordRebuildResult
// REFUSES delivery when the rebuild's seo-gaps score is below the
// original's, when any companion file or required schema is missing, or
// when any required SEO check fails — the gate blocks, it does not advise.
// (Lesson: the Ritter Brothers rebuild scored 74/C vs the original's 82/B
// because Rebuild had no SEO gate at all.)
// ---------------------------------------------------------------------------

const seoCategoryScoresShape = z.object({
  technical: z.number().min(0).max(100),
  content: z.number().min(0).max(100),
  aiReadiness: z.number().min(0).max(100),
  local: z.number().min(0).max(100),
  performance: z.number().min(0).max(100),
});

const seoBaselineShape = z.object({
  scanner: z.string().min(1).max(300),
  scannedUrl: z.string().min(1).max(2000),
  score: z.number().min(0).max(100),
  grade: z.string().min(1).max(4),
  categoryScores: seoCategoryScoresShape,
  checksSummary: z.object({
    passed: z.number().int().min(0),
    warned: z.number().int().min(0),
    failed: z.number().int().min(0),
    measured: z.number().int().min(0),
  }),
  limited: z.boolean().default(false),
  topGaps: z.array(z.string().min(1).max(300)).max(10).default([]),
});

const seoGateShape = z.object({
  buildEngine: z.string().min(1).max(300),
  scanner: z.string().min(1).max(300),
  originalScore: z.number().min(0).max(100),
  rebuildScore: z.number().min(0).max(100),
  rebuildGrade: z.string().min(1).max(4),
  categoryScores: seoCategoryScoresShape,
  companionFiles: z.object({
    sitemapXml: z.boolean(),
    llmsTxt: z.boolean(),
    llmsFullTxt: z.boolean(),
    robotsTxt: z.boolean(),
  }),
  schemaTypes: z.array(z.string().min(1).max(80)).max(30).default([]),
  coreFailures: z.array(z.string().min(1).max(300)).max(30).default([]),
  checks: z.array(gateCheckShape).min(1).max(30),
});

// The SEO gate's required checks. Every one must be present with status
// "pass" or the server refuses the delivery.
const REQUIRED_SEO_CHECKS: { id: string; label: string }[] = [
  { id: "seo-score-not-regressed", label: "seo-gaps score of the delivered rebuild is at or above the original site's baseline score" },
  { id: "sitemap-present", label: "sitemap.xml shipped with the rebuild and lists the delivered page URL" },
  { id: "schema-localbusiness", label: "LocalBusiness schema present with the specific trade subtype (bare Organization is not enough)" },
  { id: "schema-faqpage", label: "FAQPage schema present and matching the visible FAQ word-for-word" },
  { id: "llms-txt-present", label: "llms.txt shipped (business name, services, contact, FAQs)" },
  { id: "llms-full-txt-present", label: "llms-full.txt shipped (full site text in markdown)" },
  { id: "robots-ai-allowed", label: "robots.txt shipped and explicitly allows the AI crawlers (GPTBot, ClaudeBot, PerplexityBot, …)" },
  { id: "sniper-self-audit-clean", label: "Website Sniper self-audit run over the built HTML + companion files — zero core failures" },
];

// ---------------------------------------------------------------------------
// 6-Lever Obsession Audit gate wiring (Dave's order 2026-12-09)
//
// The method is the 6-Lever Obsession Audit run on plunderandriffle.com
// (~/workspace/homepage-6-lever-audit/AUDIT-2026-12-09.md): audit the page
// as a cold, impatient first-time stranger and score 6 Brain Levers, each
// 1–10, each with one line of measured evidence and the exact leak — never
// a bare number. TRY = win before the ask; CHOOSE = ONE obvious first click
// (count every competing clickable in the first viewport; memory holds ~4);
// WANT = curiosity gap / stair-stepping, strongest proof above the first
// ask; RETURN = unfinished progress / open loop to come back to; STAY = a
// personal asset the visitor would lose by leaving; SHOW = ONE concrete
// screenshot-worthy artifact + og/social meta. The brief job records the
// ORIGINAL site's baseline; the rebuild job re-audits the DELIVERED page
// with the identical method. recordRebuildResult REFUSES delivery when the
// rebuild total regresses below the baseline, when TRY or CHOOSE is under
// 6 (the money levers), or — no-website lane, no baseline — when the total
// is under the absolute bar 36/60 or TRY / CHOOSE is under 6. Every refusal
// ends with the ranked fix list (Score → Exact Leak → Concrete Fix).
// ---------------------------------------------------------------------------

const leverScoreShape = z.object({
  score: z.number().int().min(1).max(10),
  evidence: z.string().min(1).max(2000),
  leak: z.string().min(1).max(2000),
  fix: z.string().max(2000).default(""),
});

const leverSetShape = z.object({
  try: leverScoreShape,
  choose: leverScoreShape,
  want: leverScoreShape,
  return: leverScoreShape,
  stay: leverScoreShape,
  show: leverScoreShape,
});

const leverAuditShape = z.object({
  method: z.string().min(1).max(300),
  auditedUrl: z.string().min(1).max(2000),
  oneAction: z.string().min(1).max(1000),
  levers: leverSetShape,
  total: z.number().int().min(6).max(60),
});

const leverFixShape = z.object({
  lever: z.string().min(1).max(40),
  leak: z.string().min(1).max(2000),
  fix: z.string().min(1).max(2000),
});

const leverGateShape = z.object({
  method: z.string().min(1).max(300),
  auditedUrl: z.string().min(1).max(2000),
  originalTotal: z.number().int().min(0).max(60),
  levers: leverSetShape,
  total: z.number().int().min(6).max(60),
  fixes: z.array(leverFixShape).max(6).default([]),
});

const LEVER_KEYS = ["try", "choose", "want", "return", "stay", "show"] as const;
type LeverKey = (typeof LEVER_KEYS)[number];
const LEVER_LABELS: Record<LeverKey, string> = {
  try: "TRY", choose: "CHOOSE", want: "WANT", return: "RETURN", stay: "STAY", show: "SHOW",
};
// TRY and CHOOSE are the money levers: per the homepage audit, they starve
// every other lever when they fail, so both must clear 6 at delivery.
const LEVER_MONEY_MIN = 6;
// No-website lane: no page exists to baseline, so the gate flips to an
// absolute bar — total at or above 36/60 with TRY and CHOOSE at or above 6.
const SOCIAL_ABSOLUTE_LEVER_BAR = 36;

function leverSum(levers: z.infer<typeof leverSetShape>): number {
  return LEVER_KEYS.reduce((sum, k) => sum + levers[k].score, 0);
}

function checkLeverMethod(method: string): void {
  if (!method.includes("6-Lever")) {
    throw new Error("6-Lever provenance refused: the audit must be the 6-Lever Obsession Audit — name it in the method (it must include \"6-Lever\"). No substitute scoring.");
  }
}

// LocalBusiness-family @types accepted for the schema gate (mirrors Website
// Sniper's subtype set — the specific trade subtype, or LocalBusiness
// itself; a bare Organization never satisfies the gate).
const LOCAL_BUSINESS_TYPES = new Set([
  "LocalBusiness", "Plumber", "HVACBusiness", "RoofingContractor", "Electrician", "Restaurant", "FoodEstablishment",
  "Dentist", "Attorney", "LegalService", "RealEstateAgent", "AutoRepair", "HairSalon", "BeautySalon",
  "BarberShop", "HealthClub", "Gym", "MovingCompany", "Locksmith", "HousePainter", "LandscapingBusiness",
  "GeneralContractor", "ConstructionBusiness", "PetStore", "VeterinaryCare", "MedicalBusiness",
  "ProfessionalService", "HomeAndConstructionBusiness", "Store", "Bakery", "CafeOrCoffeeShop", "BarOrPub",
  "Florist", "JewelryStore", "ClothingStore", "BookStore", "Pharmacy", "DaySpa", "NailSalon",
  "DryCleaningOrLaundry", "TravelAgency", "InsuranceAgency", "AccountingService", "FinancialService",
]);

type DesignEngine = z.infer<typeof designEngineShape>;
type FinishGate = z.infer<typeof finishGateShape>;
type SeoBaseline = z.infer<typeof seoBaselineShape>;
type SeoGate = z.infer<typeof seoGateShape>;
type LeverAudit = z.infer<typeof leverAuditShape>;
type LeverGate = z.infer<typeof leverGateShape>;

function checkContractPath(contractPath: string): void {
  if (!contractPath.includes("design-engine") || !contractPath.endsWith("DESIGN.md")) {
    throw new Error(`Design Engine provenance refused: contractPath must name the real master contract you actually read (${DESIGN_ENGINE_CONTRACT_PATH}).`);
  }
}

function checkSeoScanner(scanner: string): void {
  if (!scanner.toLowerCase().includes("seo-gaps")) {
    throw new Error("SEO provenance refused: the score must come from the house seo-gaps scanner (the same scanner SEO Audit Stage runs) — no forked or substitute scoring.");
  }
}

function checkSniperEngine(buildEngine: string): void {
  if (!buildEngine.toLowerCase().includes("sniper")) {
    throw new Error("Build-engine provenance refused: rebuilds are built with Website Sniper as the build engine — name it in seoGate.buildEngine.");
  }
}

// No-website lane (Dave, 2026-12-09): businesses with no website — e.g. a
// food truck living on Instagram + Facebook — have no original site to scan,
// so there is no baseline to beat. The gate flips to an absolute bar: the
// brand-new site must score at or above this on the seo-gaps re-scan.
const SOCIAL_ABSOLUTE_SEO_BAR = 80;

const requestSummaryShape = z.object({
  id: z.number(),
  siteUrl: z.string(),
  niche: z.string(),
  status: z.string(),
  sourceType: z.string(),
  businessName: z.string().nullable(),
  instagramUrl: z.string().nullable(),
  facebookUrl: z.string().nullable(),
  googleUrl: z.string().nullable(),
  location: z.string().nullable(),
  verifyScore: z.number().nullable(),
  originalSeoScore: z.number().nullable(),
  rebuildSeoScore: z.number().nullable(),
  originalLeverTotal: z.number().nullable(),
  rebuildLeverTotal: z.number().nullable(),
  deliveryUrl: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

const requestDetailShape = z.object({
  id: z.number(),
  siteUrl: z.string(),
  niche: z.string(),
  status: z.string(),
  sourceType: z.string(),
  businessName: z.string().nullable(),
  instagramUrl: z.string().nullable(),
  facebookUrl: z.string().nullable(),
  googleUrl: z.string().nullable(),
  location: z.string().nullable(),
  businessNotes: z.string().nullable(),
  capture: captureShape.nullable(),
  references: z.array(referenceShape),
  briefText: z.string().nullable(),
  designEngine: designEngineShape.nullable(),
  finishGate: finishGateShape.nullable(),
  originalSeo: seoBaselineShape.nullable(),
  seoGate: seoGateShape.nullable(),
  originalLevers: leverAuditShape.nullable(),
  leverGate: leverGateShape.nullable(),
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
function parseSeoBaseline(raw: string | null): SeoBaseline | null {
  if (!raw) return null;
  try {
    const parsed = seoBaselineShape.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
function parseSeoGate(raw: string | null): SeoGate | null {
  if (!raw) return null;
  try {
    const parsed = seoGateShape.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
function parseLeverBaseline(raw: string | null): LeverAudit | null {
  if (!raw) return null;
  try {
    const parsed = leverAuditShape.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
function parseLeverGate(raw: string | null): LeverGate | null {
  if (!raw) return null;
  try {
    const parsed = leverGateShape.safeParse(JSON.parse(raw));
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
    sourceType: row.sourceType ?? "website",
    businessName: row.businessName ?? null,
    instagramUrl: row.instagramUrl ?? null,
    facebookUrl: row.facebookUrl ?? null,
    googleUrl: row.googleUrl ?? null,
    location: row.location ?? null,
    verifyScore: row.verifyScore ?? null,
    originalSeoScore: parseSeoBaseline(row.seoBaselineJson)?.score ?? null,
    rebuildSeoScore: parseSeoGate(row.seoGateJson)?.rebuildScore ?? null,
    originalLeverTotal: parseLeverBaseline(row.leverBaselineJson)?.total ?? null,
    rebuildLeverTotal: parseLeverGate(row.leverGateJson)?.total ?? null,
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
    sourceType: row.sourceType ?? "website",
    businessName: row.businessName ?? null,
    instagramUrl: row.instagramUrl ?? null,
    facebookUrl: row.facebookUrl ?? null,
    googleUrl: row.googleUrl ?? null,
    location: row.location ?? null,
    businessNotes: row.businessNotes ?? null,
    capture: parseCapture(row.captureJson),
    references: parseReferences(row.referencesJson),
    briefText: row.briefText ?? null,
    designEngine: parseDesignEngine(row.designEngineJson),
    finishGate: parseFinishGate(row.finishGateJson),
    originalSeo: parseSeoBaseline(row.seoBaselineJson),
    seoGate: parseSeoGate(row.seoGateJson),
    originalLevers: parseLeverBaseline(row.leverBaselineJson),
    leverGate: parseLeverGate(row.leverGateJson),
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

function normalizeSocialUrl(input: string, platform: "instagram" | "facebook" | "google"): string | null {
  const t = input.trim();
  if (!t) return null;
  // Full URL pasted
  if (/^https?:\/\//i.test(t)) {
    try {
      const u = new URL(t);
      if (!u.hostname.includes(".")) return null;
      return u.toString();
    } catch { return null; }
  }
  // @handle or bare handle
  const handle = t.replace(/^@/, "").replace(/\/$/, "").trim();
  if (!handle) return null;
  if (handle.includes(".")) {
    // looks like a domain/path without protocol
    return normalizeUrl(handle);
  }
  if (!/^[A-Za-z0-9._-]+$/.test(handle)) return null;
  if (platform === "instagram") return `https://www.instagram.com/${handle}/`;
  if (platform === "facebook") return `https://www.facebook.com/${handle}`;
  return null;
}

// ---------------------------------------------------------------------------
// Executor dispatch
// ---------------------------------------------------------------------------

function briefAssignment(req: typeof schema.rebuildRequests.$inferSelect, jobId: number): string {
  if (req.sourceType === "social") {
    const socialLines = [
      req.instagramUrl ? `Instagram: ${req.instagramUrl}` : null,
      req.facebookUrl ? `Facebook: ${req.facebookUrl}` : null,
      req.googleUrl ? `Google Business / Maps: ${req.googleUrl}` : null,
    ].filter(Boolean).join("\n");
    return [
      `You are the executor for the Award-Level Website Rebuild Space (slug: award-level-website-rebuild) — NO-WEBSITE LANE. Work quietly; send no chat report. Write results back ONLY through this Space's published actions (use artifact.invoke_action with slug "award-level-website-rebuild").`,
      ``,
      `BRIEF JOB #${jobId} — New-Site Request #${req.id} (this business has NO website yet)`,
      `Business name: ${req.businessName ?? req.siteUrl}`,
      `Niche / type: ${req.niche}`,
      req.location ? `Location / service area: ${req.location}` : `Location / service area: not supplied — extract only if the social profiles state it; never invent it.`,
      req.businessNotes ? `Owner notes (what they do / want highlighted): ${req.businessNotes}` : ``,
      `Social sources — the ONLY capture sources for this job:`,
      socialLines || "(none recorded — fail the job honestly if no source is reachable)",
      ``,
      `Do these things, from real sources only — never invent menu items, prices, hours, locations, palette, awards, or reviews that the profiles do not show:`,
      `1. CAPTURE the business from its social profiles. Fetch the Instagram and Facebook pages above (and the Google Business listing if one was supplied) with browser fetch / crawl-first where it works. Build a capture that a website can be built from: summary (what the business is, who it serves, where it operates — only what the profiles verify), sections = the proposed site bands IN ORDER derived from real social content (e.g. Hero — the business in one line from its bio, Menu / Services — only items actually posted, About / Story, Where to Find Us / Schedule — only locations & hours actually posted, Reviews / Social Proof — only if visible, Contact / Follow — links back to IG/FB), each with a heading drawn from real post/bio wording where possible and notes citing which profile/post it came from. Extract the real colour palette from profile branding / food & truck photos (hex approximations of colours actually visible) and stackNotes describing the social presence itself (platforms, posting cadence if observable, what is missing — no website, no online ordering, etc.; say "not observable" for anything you cannot see). For a food truck specifically: menu, price points, regular spots, market/event schedule, catering — include ONLY what posts actually show; if the daily location lives in Stories/posts, design the "Find us today" band around linking to Instagram rather than inventing a fixed address.`,
      `1b. NO SEO BASELINE — there is no website, so do NOT run seo-gaps on a non-existent site and do NOT invent a baseline score. Write back originalSeo as null. The gate for this lane is an ABSOLUTE bar: the finished new site must score at or above ${SOCIAL_ABSOLUTE_SEO_BAR} / 100 on a seo-gaps re-scan or the server refuses delivery. Say that plainly in the brief.`,
      `1c. NO 6-LEVER BASELINE — there is no page to audit, so do NOT invent 6-Lever scores for a site that does not exist. Write back leverBaseline as null. The 6-Lever gate for this lane is ALSO an absolute bar: the finished new site is audited with the 6-Lever Obsession Audit at delivery and must total at or above ${SOCIAL_ABSOLUTE_LEVER_BAR} / 60 with TRY at or above ${LEVER_MONEY_MIN} and CHOOSE at or above ${LEVER_MONEY_MIN}, or the server refuses delivery. Say that plainly in the brief's 6-Lever section.`,
      `2. SHORTLIST exactly 3 real Awwwards winners in or near the niche "${req.niche}". Search Awwwards (awwwards.com) for winning sites in this niche (for a food truck: restaurant / food & drink winners). For each: title, its live URL, a source citation URL (the Awwwards page or another real page that proves the award), its design DNA — palette, stack, and awards (exact honours, dates only if the source states them). Never fabricate an honour.`,
      `3. LOAD THE DESIGN ENGINE — actually read these files; do not work from memory: ~/workspace/design-engine/DESIGN.md, ~/workspace/design-engine/kit/tokens.css, ~/workspace/design-engine/kit/components.css, ~/workspace/design-engine/kit/PATTERNS.md, ~/workspace/design-engine/trades/INDEX.md — then the ONE sheet covering "${req.niche}" (restaurant sheet for food trucks) in full. Palette/type/hero come from that sheet + the business's own captured social record — never P&R green by default. TWO-PASS CRITIQUE is mandatory and recorded in designEngine.critiqueNotes exactly as in the website lane.`,
      `4. WRITE a cited design brief for a BRAND-NEW first website (not a redesign), built from the Design Engine files. INSPIRATION ONLY — an original design inspired by the references, never a copy. Cite each reference where its DNA informs a decision. Cover: positioning, palette (named Design Engine tokens + hex + role), typography, layout bands (the proposed sections from step 1, built from kit patterns), motion direction, and a conversion path built for a social-first business (tap-to-call / directions, "Find us today" linked to Instagram, menu at a glance, catering/booking enquiry where the profiles support it). The brief must ALSO carry an SEO section: no baseline exists, the absolute bar is ${SOCIAL_ABSOLUTE_SEO_BAR}, and the new site — built with Website Sniper — must ship Sniper's full plumbing (LocalBusiness subtype + FAQPage schema, sitemap.xml, llms.txt, llms-full.txt, robots.txt) and clear that bar on a seo-gaps re-scan or it will not be delivered. Local SEO matters most here: name, service area, and social links must be consistent everywhere. The brief must ALSO carry a 6-Lever section: no baseline exists (no page), and the finished site must clear the absolute 6-Lever bar — total at or above ${SOCIAL_ABSOLUTE_LEVER_BAR} / 60 with TRY and CHOOSE each at or above ${LEVER_MONEY_MIN} on a 6-Lever Obsession Audit of the delivered page — or it will not be delivered. Design for it from the start: ONE obvious first click, a win or preview before any ask, the strongest proof above the first ask, an open loop to return to, and one screenshot-worthy share artifact.`,
      ``,
      `WRITE BACK: call recordBriefResult { rebuildId: ${req.id}, jobId: ${jobId}, capture: { summary, sections: [{name, heading, notes}], palette: ["#hex", ...], stackNotes: "<social presence notes>" }, references: [exactly 3 × { title, url, sourceUrl, palette, stack, awards, notes }], briefText: "<the full cited brief, markdown ok>", designEngine: { contractPath: "~/workspace/design-engine/DESIGN.md", contractVersion: "<codification line you read>", tradeSheet: "<trades/<sheet>.md or empty>", palette: [{ token, hex, role }, ...], displayType, bodyType, heroPattern, critiqueNotes: "<two-pass critique record>" }, originalSeo: null, leverBaseline: null }. The server accepts null originalSeo and null leverBaseline ONLY for this no-website lane and refuses a brief whose Design Engine provenance does not name the real contract file.`,
      `On any hard failure (both social profiles unreachable / private with no visible content, no verifiable Awwwards winners), call recordJobFailure { jobId: ${jobId}, rebuildId: ${req.id}, reason: "<the real reason>" } — never invent a capture, a menu, a reference, or an award.`,
      ``,
      `HARD RULES: Inspiration only — never copy a winner's design and never republish Awwwards screenshots or assets. Never scrape or republish the business's Instagram/Facebook photos as site assets without noting they are the owner's own photos to supply at build time. Nothing is published, posted, or sent from this Space. No keys, endpoints, or prices in any write-back.`,
    ].join("\n");
  }
  return [
    `You are the executor for the Award-Level Website Rebuild Space (slug: award-level-website-rebuild). Work quietly; send no chat report. Write results back ONLY through this Space's published actions (use artifact.invoke_action with slug "award-level-website-rebuild").`,
    ``,
    `BRIEF JOB #${jobId} — RebuildRequest #${req.id}`,
    `Member site: ${req.siteUrl}`,
    `Niche: ${req.niche}`,
    ``,
    `Do these five things, from real sources only — never invent palette, stack, awards, scores, or site content:`,
    `1. CAPTURE the member site. Fetch it with the crawl-first tool: python3 ~/workspace/tools/crawl-first/crawl_first_fetch.py ${req.siteUrl} (fall back to browser fetch if crawl fails). Build a band map: the page's sections in order, each with its name, its actual heading text, and short notes. Extract the real colour palette (hex values actually used / visible on the site) and stack notes (framework, CMS, fonts, libraries — only what you can actually observe; say "not observable" for anything you cannot see).`,
    `1b. SEO BASELINE — run the house seo-gaps scanner on the member's ORIGINAL site (the exact scanner SEO Audit Stage runs; read ~/workspace/custom-skills/seo-gaps/SKILL.md first): python3 ~/workspace/custom-skills/seo-gaps/scripts/seo_gap_scan.py ${req.siteUrl}. Record its real output as originalSeo: the overall score + grade, the five category scores (technical / content / aiReadiness / local / performance), the checks summary (passed / warned / failed / measured), whether the scan ran in limited mode, and up to 10 headline gaps from its findings (title + measured evidence in one line each). This baseline is the bar the rebuild must clear: the server refuses any delivery whose rebuild scores below it. Never estimate, round toward a nicer number, or substitute a different scorer.`,
    `1c. 6-LEVER BASELINE — audit the member's ORIGINAL site with the 6-Lever Obsession Audit (the method run on plunderandriffle.com; full audit at ~/workspace/homepage-6-lever-audit/AUDIT-2026-12-09.md — read it). Audit the page as a cold, impatient first-time stranger who knows none of the business's jargon. FIRST state the ONE action the page wants that stranger to take (oneAction). Then score each lever 1–10 from the crawled page — evidence-based, never a bare number: every lever carries a score, one line of measured EVIDENCE (what you actually observed/counted), and the exact LEAK in one line. The rubric: TRY (win them in 30 seconds) — is there a win before the ask: a usable input, preview, or working example BEFORE any email / sign-up / login / card wall? Is the first screen pre-filled or a working example rather than a blank page / empty state? Does line 1 carry the payoff? CHOOSE (automatic first click) — COUNT every competing clickable element in the first viewport/screen (nav items, buttons, links, pop-ups, pricing tiers, cards) and put the count in the evidence; human short-term memory holds ~4, so a page asking for many more competing first clicks leaks; is there ONE obvious next step? WANT (dopamine & stair-stepping) — is the page predictable top-to-bottom (hero → grid → features → FAQ = leak) or does it carry a curiosity gap / 50-50 anticipation / escalating stakes? Where does the strongest specific proof sit — above the first ask, or buried below grids and features? RETURN (bring them back without spam) — is there unfinished progress a visitor would return to: progress started above 0%, a pre-filled or half-built thing, proximity to a milestone, an open loop / connected narrative? Or is it a one-visit brochure? STAY (make leaving feel like a loss) — does the page start building a personal asset the visitor would lose by leaving: a saved job, a score, a scoreboard, their own data, a streak — or is there nothing of theirs on it? SHOW (users as free marketing) — is there ONE concrete screenshot-worthy artifact (results card, identity card, "I discovered…" moment, shareable visual) a visitor would drop into a group chat? Do og/social meta exist so a shared link renders as an artifact, not a bare URL? The total is the sum of the six scores (/60) — the server validates it and refuses a mismatch. This baseline is the second bar the rebuild must clear: the server refuses any delivery whose 6-Lever total falls below it, or whose TRY or CHOOSE is under ${LEVER_MONEY_MIN}. Never estimate, soften, or round a score toward a nicer number.`,
    `2. SHORTLIST exactly 3 real Awwwards winners in or near the niche "${req.niche}". Search Awwwards (awwwards.com) for winning sites in this niche. For each: title, its live URL, a source citation URL (the Awwwards page or another real page that proves the award), its design DNA — palette (real hex / colour names from that site), stack (observed tech/approach), and awards (the exact Awwwards honours it holds, e.g. Site of the Day / Honorable Mention, with dates only if the source states them). If you cannot verify an award, leave that detail honest — never fabricate an honour.`,
    `3. LOAD THE DESIGN ENGINE — actually read these files; do not work from memory or from this summary:`,
    `   - Master contract: ~/workspace/design-engine/DESIGN.md`,
    `   - Kit tokens: ~/workspace/design-engine/kit/tokens.css · components: ~/workspace/design-engine/kit/components.css · patterns: ~/workspace/design-engine/kit/PATTERNS.md`,
    `   - Trade bank index: ~/workspace/design-engine/trades/INDEX.md — then open the ONE sheet that covers the niche "${req.niche}" and read that sheet file in full.`,
    `   The member's site is a CLIENT site in Design Engine terms: palette, type pairing, and hero pattern come from that trade sheet + the member's own captured record — never P&R green by default. The master contract's discipline always applies: tokens only, one accent, kit components only, real details only. If no trade sheet covers this niche, record tradeSheet as "" in the provenance and work from the master contract's discipline alone, saying so in the brief. There is no opt-out from the contract.`,
    `   TWO-PASS CRITIQUE (mandatory, recorded): Pass 1 — plan tokens, type pairing, and hero from the trade sheet and the member's real world (their trade, materials, vernacular, real photos). Pass 2 — critique that plan against the contract's banned AI defaults (generic cream #F4F1EA + any-serif + terracotta, near-black + acid green, broadsheet hairlines, identical SaaS card grids, eyebrows without the dash rule, pink/purple gradients, glow, the retired Ink skin) and record what you changed and why in designEngine.critiqueNotes.`,
    `4. WRITE a cited design brief for redesigning the member's site, built from the Design Engine files you read in step 3. The brief is INSPIRATION ONLY: an ORIGINAL redesign direction inspired by the references — never a copy of any winner's design, layout, copy, or assets. Cite each reference inside the brief where its DNA informs a decision. Cover: positioning, palette (named Design Engine tokens — token name + hex + role, drawn from the trade sheet / kit tokens; no invented hex values), typography (the sheet's display + body pairing), layout bands (mapped to the member's captured sections, built from kit patterns), motion/interaction direction, and what to keep from the member's current site. The brief must ALSO carry an SEO section: the original site's seo-gaps baseline (score, grade, category scores, headline gaps from step 1b) and the explicit requirement that the rebuild — built with Website Sniper as the build engine — ships Sniper's full SEO/AEO/LLM plumbing (LocalBusiness + FAQPage schema, sitemap.xml, llms.txt, llms-full.txt, robots.txt) and scores AT OR ABOVE that baseline on a seo-gaps re-scan, or it will not be delivered. The brief must ALSO carry a 6-Lever section: the original site's 6-Lever baseline total /60 from step 1c, its weakest lever named with its leak, and the explicit requirement that the rebuild must NOT regress the total and must clear TRY at or above ${LEVER_MONEY_MIN} and CHOOSE at or above ${LEVER_MONEY_MIN} on a 6-Lever re-audit of the delivered page, or it will not be delivered.`,
    ``,
    `WRITE BACK: call recordBriefResult { rebuildId: ${req.id}, jobId: ${jobId}, capture: { summary, sections: [{name, heading, notes}], palette: ["#hex", ...], stackNotes }, references: [exactly 3 × { title, url, sourceUrl, palette, stack, awards, notes }], briefText: "<the full cited brief, markdown ok>", designEngine: { contractPath: "~/workspace/design-engine/DESIGN.md", contractVersion: "<the contract's codification line you read, e.g. Warm skin — codified 2026-12-05>", tradeSheet: "<trades/<sheet>.md, or empty string if no sheet covers this niche>", palette: [{ token: "<token name>", hex: "<hex>", role: "<role>" }, ...], displayType: "<display typeface from the sheet>", bodyType: "<body typeface from the sheet>", heroPattern: "<the sheet's hero pattern in one line>", critiqueNotes: "<your two-pass critique record: the raw plan, what the critique rejected or changed, and why>" }, originalSeo: { scanner: "seo-gaps (~/workspace/custom-skills/seo-gaps/scripts/seo_gap_scan.py)", scannedUrl: "${req.siteUrl}", score: <the scanner's real overall score>, grade: "<the scanner's grade>", categoryScores: { technical: <n>, content: <n>, aiReadiness: <n>, local: <n>, performance: <n> }, checksSummary: { passed: <n>, warned: <n>, failed: <n>, measured: <n> }, limited: <true if the scan ran limited>, topGaps: ["<headline gap + measured evidence>", ...] }, leverBaseline: { method: "6-Lever Obsession Audit", auditedUrl: "${req.siteUrl}", oneAction: "<the ONE action the page wants the cold stranger to take>", levers: { try: { score: <1-10>, evidence: "<measured observation>", leak: "<the exact leak in one line>", fix: "<concrete fix, or empty>" }, choose: { score: <1-10>, evidence: "<the counted first-viewport clickables>", leak: "<...>", fix: "<...>" }, want: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" }, return: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" }, stay: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" }, show: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" } }, total: <the sum of the six scores, 6-60> } }. The server refuses a brief whose provenance does not name the real contract file, refuses an SEO baseline that does not name the seo-gaps scanner, and refuses a 6-Lever baseline whose method does not name the 6-Lever Obsession Audit or whose total is not the sum of its six scores.`,
    `On any hard failure (site unreachable, no verifiable Awwwards winners in the niche, seo-gaps scan cannot run, 6-Lever audit cannot be completed from the crawled page), call recordJobFailure { jobId: ${jobId}, rebuildId: ${req.id}, reason: "<the real reason>" } — never invent a capture, a reference, an award, or a score.`,
    ``,
    `HARD RULES: Inspiration only — never copy a winner's design and never republish Awwwards screenshots or assets (Awwwards content remains its creators' property; Awwwards terms reserve commercial use). Nothing is published, posted, or sent from this Space. No keys, endpoints, or prices in any write-back.`,
  ].join("\n");
}

function rebuildAssignment(req: typeof schema.rebuildRequests.$inferSelect, jobId: number): string {
  const baseline = parseSeoBaseline(req.seoBaselineJson);
  const leverBaseline = parseLeverBaseline(req.leverBaselineJson);
  const isSocial = req.sourceType === "social";
  return [
    `You are the executor for the Award-Level Website Rebuild Space (slug: award-level-website-rebuild)${isSocial ? " — NO-WEBSITE LANE (building this business's FIRST website)" : ""}. Work quietly; send no chat report. Write results back ONLY through this Space's published actions (use artifact.invoke_action with slug "award-level-website-rebuild").`,
    ``,
    `${isSocial ? "NEW-SITE" : "REBUILD"} JOB #${jobId} — RebuildRequest #${req.id} (brief APPROVED by the member — the server has verified this; never build an unapproved brief)`,
    isSocial ? `Business: ${req.businessName ?? req.siteUrl}` : `Member site: ${req.siteUrl}`,
    isSocial ? `Social sources: ${[req.instagramUrl, req.facebookUrl, req.googleUrl].filter(Boolean).join(" · ") || req.siteUrl}` : ``,
    `Niche: ${req.niche}`,
    isSocial
      ? `SEO — ABSOLUTE BAR (no-website lane): there is NO original site and NO baseline. Your new site must score AT OR ABOVE ${SOCIAL_ABSOLUTE_SEO_BAR} / 100 on a seo-gaps re-scan or the server refuses delivery. Report seoGate.originalScore as ${SOCIAL_ABSOLUTE_SEO_BAR} (the bar) so the server can verify the comparison. LocalBusiness subtype for this niche: for a food truck use Restaurant / FoodEstablishment with servesCuisine + priceRange only where the capture verifies them; sameAs must list the real Instagram/Facebook URLs.`
      : baseline
        ? `SEO BASELINE (seo-gaps scan of the original site, recorded with the brief): ${baseline.score} / 100, grade ${baseline.grade} — Technical ${baseline.categoryScores.technical} · Content ${baseline.categoryScores.content} · AI Readiness ${baseline.categoryScores.aiReadiness} · Local ${baseline.categoryScores.local} · Performance ${baseline.categoryScores.performance}. Your rebuild must score AT OR ABOVE ${baseline.score} on a seo-gaps re-scan or the server refuses delivery.`
        : `SEO BASELINE: none was recorded with this brief (it predates the SEO gate wiring). Before building, run the seo-gaps scanner on the original site yourself (step SEO-1 below) and use that real score as the baseline your rebuild must meet or beat; report it as seoGate.originalScore.`,
    isSocial
      ? `6-LEVER — ABSOLUTE BAR (no-website lane): there is NO original page and NO 6-Lever baseline. Your new site is audited with the 6-Lever Obsession Audit at delivery and must total AT OR ABOVE ${SOCIAL_ABSOLUTE_LEVER_BAR} / 60 with TRY at or above ${LEVER_MONEY_MIN} and CHOOSE at or above ${LEVER_MONEY_MIN} or the server refuses delivery. Report leverGate.originalTotal as ${SOCIAL_ABSOLUTE_LEVER_BAR} (the bar) so the server can verify the comparison.`
      : leverBaseline
        ? `6-LEVER BASELINE (6-Lever Obsession Audit of the original site, recorded with the brief): total ${leverBaseline.total} / 60 — TRY ${leverBaseline.levers.try.score} · CHOOSE ${leverBaseline.levers.choose.score} · WANT ${leverBaseline.levers.want.score} · RETURN ${leverBaseline.levers.return.score} · STAY ${leverBaseline.levers.stay.score} · SHOW ${leverBaseline.levers.show.score}. The ONE action the original page wants: ${leverBaseline.oneAction}. Your rebuild must total AT OR ABOVE ${leverBaseline.total} / 60 on a 6-Lever re-audit AND clear TRY at or above ${LEVER_MONEY_MIN} and CHOOSE at or above ${LEVER_MONEY_MIN} or the server refuses delivery.`
        : `6-LEVER BASELINE: none was recorded with this brief (it predates the 6-Lever wiring). Before building, audit the original site yourself with the 6-Lever Obsession Audit (step LEVER-1 below) and use that real total as the baseline your rebuild must meet or beat; report it as leverGate.originalTotal. TRY and CHOOSE must still each clear ${LEVER_MONEY_MIN}.`,
    `Approved brief:`,
    req.briefText ?? "(see getRebuild for the full record)",
    ``,
    `BUILD ENGINE: WEBSITE SNIPER. This rebuild is built with Website Sniper as its build engine — Rebuild supplies the award-level design layer (the approved brief, the Design Engine), Sniper supplies the production plumbing that already passes the house scanner. Build to Sniper's standard (its build lane lives in ~/workspace/ts-spaces/website-sniper/ — the self-audit in its server actions is the checklist): a lean, fast single-file page plus companion files, shipped together:`,
    `   - index page: title tag (service + city, 15–65 chars), meta description (50–165 chars), canonical URL, explicit robots meta (index,follow), Open Graph + Twitter cards, exactly one H1, clean heading hierarchy, semantic landmarks, descriptive alt text on every image.`,
    `   - Structured data: LocalBusiness JSON-LD with the SPECIFIC trade subtype for this niche (RoofingContractor, Plumber, Dentist, … — a bare Organization does NOT pass), carrying the member's real NAP, hours, and geo only where their captured site verifies them; aggregateRating ONLY if the member's real site shows a verified rating — never invent one.`,
    `   - FAQPage JSON-LD whose questions match a VISIBLE FAQ section (5+ real Q&As drawn from the member's actual services) word-for-word, plus at least 3 question-shaped H2/H3 headings (AEO).`,
    `   - Companion files, all shipped and reachable beside the delivered page: sitemap.xml (lists the delivered page URL), llms.txt (name, services, contact, FAQs), llms-full.txt (the full page text in markdown), robots.txt (explicitly Allows the AI crawlers — GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, anthropic-ai — and carries the Sitemap line).`,
    `   - Performance: lean single-file build (inline CSS, no heavy external scripts, no hotlinked images, webfonts with display=swap, lazy below-fold images) — the original's speed is part of the baseline; a prettier-but-slower page fails the gate.`,
    `DESIGN ENGINE — BUILD ONLY FROM THE KIT. Before building, re-read the actual files (never from memory): ~/workspace/design-engine/DESIGN.md, ~/workspace/design-engine/kit/tokens.css, ~/workspace/design-engine/kit/components.css, ~/workspace/design-engine/kit/PATTERNS.md, and the trade sheet recorded in the brief's Design Engine provenance (getRebuild returns it as designEngine.tradeSheet). Build only from kit components and kit tokens: no new hex values, fonts, radii, or shadows in the page; one accent; one primary action per screen; Lucide SVG icons only, never emoji as icons.`,
    isSocial
      ? `Build the finished FIRST website as an ORIGINAL page that follows the approved brief. Use the business's real facts from their captured social profiles — never invent menu items, prices, hours, locations, testimonials, or claims their Instagram/Facebook do not make. For a food truck: if no fixed address is verified, do NOT invent one — build a "Find us today" band that links to Instagram/Facebook for the daily spot. Link the site back to the real IG/FB profiles everywhere (header, footer, sameAs schema). The design is inspired by the shortlisted references, never a copy of any winner's design, layout, copy, or assets.`
      : `Build the finished redesign as an ORIGINAL page that follows the approved brief. Use the member's real business facts from their captured site — never invent services, prices, testimonials, or claims their site does not make. The design is inspired by the shortlisted references, never a copy of any winner's design, layout, copy, or assets.`,
    `Deliver the redesign as a review page the member can open (a temp publish is fine — house temp pages last 7 days; say the expiry in your verify notes). The companion files must be reachable at <delivery-root>/sitemap.xml, /llms.txt, /llms-full.txt, /robots.txt so the scanners can measure them. Nothing goes live on the member's own domain — this is a review page only, nothing is published, posted, or sent on their behalf.`,
    isSocial
      ? `FINISH GATE — RUN IT BEFORE WRITING BACK; IT BLOCKS DELIVERY. Screenshot the ACTUAL delivered page at 360 / 768 / 1024 / 1440 / 1920 and judge the screenshots, not the code: no placeholder text, no invented details (every menu item, name, price, hour, and location traces to the captured social profiles), WCAG AA contrast on every text element, no overflow, column drift, clipped text, or broken images. Run axe-core against the delivered page and record its result. Also score the page honestly 0–100 against the brief + the contract, with concrete verify notes (what passed, what fell short).`
      : `FINISH GATE — RUN IT BEFORE WRITING BACK; IT BLOCKS DELIVERY. Screenshot the ACTUAL delivered page at 360 / 768 / 1024 / 1440 / 1920 and judge the screenshots, not the code: no placeholder text, no invented details (every number, name, price, hour traces to the member's captured site), WCAG AA contrast on every text element, no overflow, column drift, clipped text, or broken images. Run axe-core against the delivered page and record its result. Also score the page honestly 0–100 against the brief + the contract, with concrete verify notes (what passed, what fell short).`,
    `The server REFUSES recordRebuildResult unless finishGate carries EVERY required check below with status "pass" and a concrete detail note:`,
    ...REQUIRED_GATE_CHECKS.map((c) => `   - id "${c.id}": ${c.label}`),
    `If any check fails, fix the page and re-run the gate — never write back a failing or partial gate, and never soften a fail into a pass.`,
    ``,
    `SEO GATE — RUN IT BEFORE WRITING BACK; IT BLOCKS DELIVERY JUST LIKE THE FINISH GATE.`,
    `SEO-1. Run Website Sniper's self-audit over the built HTML + companion files (the deterministic checklist in ~/workspace/ts-spaces/website-sniper/server/src/actions.ts, categories Technical / Content / AI Readiness / Local / Performance): zero CORE failures is required. Fix and re-audit until clean — a core failure (missing title/meta/canonical, not exactly one H1, no LocalBusiness subtype schema, no/mismatched FAQPage schema, missing llms.txt, robots.txt blocking or not naming the AI crawlers, invented rating) blocks delivery.`,
    `SEO-2. Re-scan the DELIVERED rebuild with the house seo-gaps scanner — the same scanner SEO Audit Stage runs, never a fork or substitute (read ~/workspace/custom-skills/seo-gaps/SKILL.md): python3 ~/workspace/custom-skills/seo-gaps/scripts/seo_gap_scan.py <delivery URL>. Record its real overall score, grade, and five category scores.`,
    isSocial
      ? `SEO-3. Compare against the ABSOLUTE BAR: the new site's seo-gaps score must be AT OR ABOVE ${SOCIAL_ABSOLUTE_SEO_BAR}. If it is below — even by a point — the site is NOT done: fix the measured gaps the scanner names (structured data, sitemap, llms files, headings, speed) and re-scan. Report seoGate.originalScore as ${SOCIAL_ABSOLUTE_SEO_BAR}. Never write back a below-bar score and never soften a fail into a pass.`
      : `SEO-3. Compare: the rebuild's seo-gaps score must be AT OR ABOVE the original site's baseline score recorded above. If it is below — even by a point — the rebuild is NOT done: fix the measured gaps the scanner names (structured data, sitemap, llms files, headings, speed) and re-scan. Never write back a regressed score and never soften a fail into a pass.`,
    `The server REFUSES recordRebuildResult unless seoGate carries EVERY required SEO check below with status "pass" and a concrete detail note, all four companion files present, LocalBusiness-family + FAQPage in schemaTypes, an empty coreFailures list, and rebuildScore >= originalScore (for the no-website lane, originalScore is the ${SOCIAL_ABSOLUTE_SEO_BAR}-point absolute bar):`,
    ...REQUIRED_SEO_CHECKS.map((c) => `   - id "${c.id}": ${c.label}`),
    ``,
    `LEVER GATE — RUN IT BEFORE WRITING BACK; IT BLOCKS DELIVERY JUST LIKE THE SEO GATE.`,
    `LEVER-1. Re-audit the DELIVERED page with the 6-Lever Obsession Audit — the identical method and rubric used for the baseline (full audit at ~/workspace/homepage-6-lever-audit/AUDIT-2026-12-09.md). Audit as a cold, impatient first-time stranger. State the ONE action the delivered page wants first. Score each lever 1–10 from the delivered page itself, evidence-based, never a bare number: TRY — a win / usable input / preview / working example BEFORE any email, sign-up, login, or card wall, first screen pre-filled or a working example, line 1 carrying the payoff; CHOOSE — COUNT every competing clickable in the first viewport (nav items, buttons, links, pop-ups, pricing tiers, cards) and put the count in the evidence — memory holds ~4, and there must be ONE obvious next step; WANT — curiosity gap / 50-50 anticipation / escalating stakes rather than a predictable hero → grid → features → FAQ march, and the strongest specific proof ABOVE the first ask; RETURN — unfinished progress above 0%, a pre-filled or half-built thing, milestone proximity, an open loop a visitor would return to; STAY — a personal asset started on the page (saved job, score, scoreboard, their own data, a streak) the visitor would lose by leaving; SHOW — ONE concrete screenshot-worthy artifact plus og/social meta so a shared link renders as an artifact. Every lever carries score + measured evidence + the exact leak; any lever under ${LEVER_MONEY_MIN} must ALSO carry its concrete fix in its lever record.`,
    isSocial
      ? `LEVER-2. Compare against the ABSOLUTE BAR: total at or above ${SOCIAL_ABSOLUTE_LEVER_BAR} / 60 AND TRY at or above ${LEVER_MONEY_MIN} AND CHOOSE at or above ${LEVER_MONEY_MIN}. Report leverGate.originalTotal as ${SOCIAL_ABSOLUTE_LEVER_BAR}.`
      : `LEVER-2. Compare: the rebuild's 6-Lever total must be AT OR ABOVE the original site's baseline total recorded above, AND TRY and CHOOSE must each be at or above ${LEVER_MONEY_MIN} — the money levers; per the homepage audit, CHOOSE/TRY starve every other lever when they fail.`,
    `LEVER-3. If the gate fails, the page is NOT done: fix what the rubric names — cut competing first-viewport clicks until ONE obvious next step remains, move a win/preview above any sign-in or email wall, surface the strongest proof above the first ask, add the open loop / personal asset / share artifact the rubric calls for — then re-audit. Never write back a failing gate and never soften a score. A refusal returns the ranked fix list (Score → Exact Leak → Concrete Fix), so a write-back that fails tells you exactly what to fix.`,
    `The server REFUSES recordRebuildResult unless leverGate names the 6-Lever Obsession Audit as its method, its total equals the sum of its six lever scores, ${isSocial ? `its total clears the ${SOCIAL_ABSOLUTE_LEVER_BAR}/60 absolute bar with originalTotal reported as ${SOCIAL_ABSOLUTE_LEVER_BAR}` : "its total is at or above the recorded baseline with originalTotal matching that baseline"}, TRY and CHOOSE are each at or above ${LEVER_MONEY_MIN}, and every lever under ${LEVER_MONEY_MIN} carries a concrete fix.`,
    ``,
    `WRITE BACK: call recordRebuildResult { rebuildId: ${req.id}, jobId: ${jobId}, deliveryUrl: "<the review page URL>", verifyScore: <0-100 integer>, verifyNotes: "<what you verified, including the page expiry>", finishGate: { contractPath: "~/workspace/design-engine/DESIGN.md", contractVersion: "<the contract's codification line>", tradeSheet: "<the sheet you built from>", kitComponents: ["<kit component / pattern names you actually used, e.g. .btn .btn-primary, .card, .win-card>", ...], checks: [{ id: "<required check id>", label: "<check label>", status: "pass", detail: "<what you actually observed>" }, ...] }, seoGate: { buildEngine: "Website Sniper", scanner: "seo-gaps (~/workspace/custom-skills/seo-gaps/scripts/seo_gap_scan.py)", originalScore: <the baseline score>, rebuildScore: <the delivered page's real seo-gaps score>, rebuildGrade: "<its grade>", categoryScores: { technical: <n>, content: <n>, aiReadiness: <n>, local: <n>, performance: <n> }, companionFiles: { sitemapXml: <true only if shipped + reachable>, llmsTxt: <true only if shipped>, llmsFullTxt: <true only if shipped>, robotsTxt: <true only if shipped> }, schemaTypes: ["<every JSON-LD @type on the delivered page>", ...], coreFailures: [], checks: [{ id: "<required SEO check id>", label: "<check label>", status: "pass", detail: "<the measured evidence>" }, ...] }, leverGate: { method: "6-Lever Obsession Audit", auditedUrl: "<the delivered page URL>", originalTotal: <${isSocial ? `the absolute bar, ${SOCIAL_ABSOLUTE_LEVER_BAR}` : "the original site's baseline total"}>, levers: { try: { score: <1-10>, evidence: "<measured observation>", leak: "<exact leak>", fix: "<concrete fix — required non-empty for any lever under 6>" }, choose: { score: <1-10>, evidence: "<the counted first-viewport clickables>", leak: "<...>", fix: "<...>" }, want: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" }, return: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" }, stay: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" }, show: { score: <1-10>, evidence: "<...>", leak: "<...>", fix: "<...>" } }, total: <the sum of the six scores, 6-60>, fixes: [{ lever: "<lever key, e.g. try>", leak: "<exact leak>", fix: "<concrete fix>" }, ... ranked highest-impact first, covering every lever under 6] } }.`,
    `On any hard failure, call recordJobFailure { jobId: ${jobId}, rebuildId: ${req.id}, reason: "<the real reason>" } — never invent a delivery URL, a score, a companion file, or a schema type.`,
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
        newSites: z.number(),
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
          newSites: rows.filter((r) => r.sourceType === "social").length,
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
        siteUrl: url, niche: args.niche.trim(), status: "brief-pending", sourceType: "website", createdAt: now, updatedAt: now,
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

  submitSocialBuild: defineAction({
    description: "Submits a business with NO website (e.g. a food truck on Instagram + Facebook only) for a brand-new award-level site; capture and brief come from its social profiles (plus Google Business if supplied), with no SEO baseline — the new site is held to an absolute 80/100 seo-gaps bar instead. Queues the brief job and dispatches the executor immediately.",
    request: z.object({
      businessName: z.string().trim().min(2).max(200),
      niche: z.string().trim().min(2).max(200),
      instagramUrl: z.string().trim().max(2000).default(""),
      facebookUrl: z.string().trim().max(2000).default(""),
      googleUrl: z.string().trim().max(2000).default(""),
      location: z.string().trim().max(300).default(""),
      businessNotes: z.string().trim().max(2000).default(""),
    }),
    response: z.object({ id: z.number(), dispatched: z.boolean() }),
    async handler(ctx, args) {
      const ig = args.instagramUrl ? normalizeSocialUrl(args.instagramUrl, "instagram") : null;
      if (args.instagramUrl && !ig) throw new Error("That Instagram link or handle doesn't look right — paste the full instagram.com link or your @handle.");
      const fb = args.facebookUrl ? normalizeSocialUrl(args.facebookUrl, "facebook") : null;
      if (args.facebookUrl && !fb) throw new Error("That Facebook link or page name doesn't look right — paste the full facebook.com link or your page name.");
      const gmb = args.googleUrl ? normalizeUrl(args.googleUrl) : null;
      if (args.googleUrl && !gmb) throw new Error("That Google Business / Maps link doesn't look right — paste the full link.");
      if (!ig && !fb) throw new Error("Add at least one social profile — your Instagram or Facebook link/handle. That's what your new site is built from.");
      const primary = ig ?? fb ?? gmb;
      if (!primary) throw new Error("Add at least one social profile — your Instagram or Facebook link/handle.");
      const db = ctx.db<typeof schema>();
      const now = new Date();
      const inserted = await db.insert(schema.rebuildRequests).values({
        siteUrl: primary,
        niche: args.niche.trim(),
        status: "brief-pending",
        sourceType: "social",
        businessName: args.businessName.trim(),
        instagramUrl: ig,
        facebookUrl: fb,
        googleUrl: gmb,
        location: args.location.trim() || null,
        businessNotes: args.businessNotes.trim() || null,
        createdAt: now, updatedAt: now,
      }).returning({ id: schema.rebuildRequests.id });
      const row = inserted[0];
      if (!row) throw new Error("Could not create the new-site request.");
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
    description: "Executor write-back: stores the capture, the 3 shortlisted Awwwards references, the cited brief, its Design Engine provenance (contract, trade sheet, token palette, two-pass critique), and — for website rebuilds — the original site's SEO baseline from the house seo-gaps scanner (the same scanner SEO Audit Stage runs) plus its 6-Lever Obsession Audit baseline (six lever scores with evidence and leaks, total /60); for the no-website (social) lane originalSeo and leverBaseline are null because there is no site to scan or audit, and the delivery gates flip to absolute bars (80/100 SEO, 36/60 6-Lever with TRY and CHOOSE at or above 6). Moves the request to brief-ready. Refuses provenance that does not name the real Design Engine contract, refuses a website-lane SEO baseline that does not name the seo-gaps scanner, refuses a null SEO or 6-Lever baseline on a website-lane request, and refuses a 6-Lever baseline whose method does not name the 6-Lever Obsession Audit or whose total is not the sum of its six scores.",
    request: z.object({
      rebuildId: z.number().int().positive(),
      jobId: z.number().int().positive(),
      capture: captureShape,
      references: z.array(referenceShape).length(3),
      briefText: z.string().trim().min(20).max(30000),
      designEngine: designEngineShape,
      originalSeo: seoBaselineShape.nullable().optional(),
      leverBaseline: leverAuditShape.nullable().optional(),
    }),
    response: okTrue,
    async handler(ctx, args): Promise<z.infer<typeof okTrue>> {
      checkContractPath(args.designEngine.contractPath);
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.rebuildId)))[0];
      if (!row) throw new Error("Rebuild request not found.");
      const isSocial = row.sourceType === "social";
      if (isSocial) {
        if (args.originalSeo) checkSeoScanner(args.originalSeo.scanner);
        if (args.leverBaseline) {
          checkLeverMethod(args.leverBaseline.method);
          throw new Error("6-Lever baseline refused: the no-website (social) lane must write back a null leverBaseline — there is no page to audit. The delivery gate for this lane is the absolute bar (total 36/60, TRY and CHOOSE at or above 6), not a baseline.");
        }
      } else {
        if (!args.originalSeo) throw new Error("SEO baseline refused: a website rebuild must record the original site's seo-gaps baseline — only the no-website (social) lane may write back a null baseline.");
        checkSeoScanner(args.originalSeo.scanner);
        if (!args.leverBaseline) throw new Error("6-Lever baseline refused: a website rebuild must record the original site's 6-Lever baseline — only the no-website (social) lane may write back a null baseline");
        checkLeverMethod(args.leverBaseline.method);
        const sum = leverSum(args.leverBaseline.levers);
        if (args.leverBaseline.total !== sum) {
          throw new Error(`6-Lever baseline refused: reported total ${args.leverBaseline.total} does not equal the sum of the six lever scores (${sum}). Score each lever from the crawled page and report the real total.`);
        }
      }
      const now = new Date();
      await db.update(schema.rebuildRequests).set({
        status: "brief-ready",
        captureJson: JSON.stringify(args.capture),
        referencesJson: JSON.stringify(args.references),
        briefText: args.briefText,
        designEngineJson: JSON.stringify(args.designEngine),
        seoBaselineJson: args.originalSeo ? JSON.stringify(args.originalSeo) : null,
        leverBaselineJson: args.leverBaseline ? JSON.stringify(args.leverBaseline) : null,
        failureReason: null,
        updatedAt: now,
      }).where(eq(schema.rebuildRequests.id, args.rebuildId));
      await db.update(schema.jobs).set({ status: "done", completedAt: now }).where(eq(schema.jobs.id, args.jobId));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  recordRebuildResult: defineAction({
    description: "Executor write-back: stores the delivered redesign URL, verify score, verify notes, the Design Engine finish-gate record, the SEO gate record (Website Sniper build engine + house seo-gaps scanner — the same scanner SEO Audit Stage runs), and the 6-Lever gate record (6-Lever Obsession Audit of the delivered page). Refuses unapproved briefs, refuses any delivery whose finish gate is missing a required check or carries a failed check, refuses any delivery that fails the SEO gate (website lane: seo-gaps score below the original baseline; social lane: below the absolute 80/100 bar; plus missing companion files, missing LocalBusiness or FAQPage schema, Sniper core failures, or a missing/failed required SEO check), and refuses any delivery that fails the 6-Lever gate: a method that does not name the 6-Lever Obsession Audit, a total that is not the sum of its six scores, a total below the original site's baseline (social lane: below the absolute 36/60 bar, with leverGate.originalTotal reporting that bar), TRY or CHOOSE under 6, or any lever under 6 without a concrete fix — every 6-Lever refusal ends with the ranked fix list (Score → Exact Leak → Concrete Fix). All three gates block delivery until the page is fixed and re-verified.",
    request: z.object({
      rebuildId: z.number().int().positive(),
      jobId: z.number().int().positive(),
      deliveryUrl: z.string().trim().min(8).max(2000),
      verifyScore: z.number().int().min(0).max(100),
      verifyNotes: z.string().trim().min(1).max(5000),
      finishGate: finishGateShape,
      seoGate: seoGateShape,
      leverGate: leverGateShape,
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
      // --- SEO gate (blocking, same discipline as the finish gate) ---
      checkSniperEngine(args.seoGate.buildEngine);
      checkSeoScanner(args.seoGate.scanner);
      const db = ctx.db<typeof schema>();
      const row = (await db.select().from(schema.rebuildRequests).where(eq(schema.rebuildRequests.id, args.rebuildId)))[0];
      if (!row) throw new Error("Rebuild request not found.");
      const seoProblems: string[] = [];
      const baseline = parseSeoBaseline(row.seoBaselineJson);
      const isSocial = row.sourceType === "social";
      // Website lane: bar = the original site's recorded baseline.
      // No-website lane: no baseline exists — bar = the absolute threshold,
      // and the executor must report that bar as originalScore.
      const threshold = isSocial && !baseline ? SOCIAL_ABSOLUTE_SEO_BAR : (baseline ? baseline.score : args.seoGate.originalScore);
      const originalScore = threshold;
      if (baseline && Math.abs(args.seoGate.originalScore - baseline.score) > 0.5) {
        seoProblems.push(`reported originalScore ${args.seoGate.originalScore} does not match the baseline recorded with the brief (${baseline.score}) — report the scanner's real numbers`);
      }
      if (isSocial && !baseline && Math.abs(args.seoGate.originalScore - SOCIAL_ABSOLUTE_SEO_BAR) > 0.5) {
        seoProblems.push(`no-website lane: reported originalScore ${args.seoGate.originalScore} must be the absolute bar ${SOCIAL_ABSOLUTE_SEO_BAR} — there is no original site, so report the bar, not an invented baseline`);
      }
      if (args.seoGate.rebuildScore < originalScore) {
        seoProblems.push(isSocial && !baseline
          ? `new site seo-gaps score ${args.seoGate.rebuildScore} is BELOW the absolute bar ${SOCIAL_ABSOLUTE_SEO_BAR} for businesses with no prior website — a first website that starts below the bar is not delivered; fix the measured gaps and re-scan`
          : `rebuild seo-gaps score ${args.seoGate.rebuildScore} is BELOW the original site's baseline ${originalScore} — a rebuild that scores lower than the site it replaces is not delivered; fix the measured gaps and re-scan`);
      }
      const missingFiles: string[] = [];
      if (!args.seoGate.companionFiles.sitemapXml) missingFiles.push("sitemap.xml");
      if (!args.seoGate.companionFiles.llmsTxt) missingFiles.push("llms.txt");
      if (!args.seoGate.companionFiles.llmsFullTxt) missingFiles.push("llms-full.txt");
      if (!args.seoGate.companionFiles.robotsTxt) missingFiles.push("robots.txt");
      if (missingFiles.length > 0) seoProblems.push(`missing Sniper companion file(s): ${missingFiles.join(", ")}`);
      if (!args.seoGate.schemaTypes.some((t) => LOCAL_BUSINESS_TYPES.has(t))) {
        seoProblems.push(`no LocalBusiness-family schema on the delivered page (found: ${args.seoGate.schemaTypes.join(", ") || "none"}) — Sniper builds carry LocalBusiness JSON-LD with the specific trade subtype`);
      }
      if (!args.seoGate.schemaTypes.includes("FAQPage")) {
        seoProblems.push("no FAQPage schema on the delivered page — Sniper builds carry FAQPage JSON-LD matching the visible FAQ word-for-word");
      }
      if (args.seoGate.coreFailures.length > 0) {
        seoProblems.push(`Website Sniper self-audit core failure(s) remain: ${args.seoGate.coreFailures.join("; ")}`);
      }
      const seoById = new Map(args.seoGate.checks.map((c) => [c.id, c]));
      for (const req of REQUIRED_SEO_CHECKS) {
        const check = seoById.get(req.id);
        if (!check) seoProblems.push(`missing required SEO check "${req.id}"`);
        else if (check.status !== "pass") seoProblems.push(`SEO check "${req.id}" did not pass (${check.detail || "no detail recorded"})`);
      }
      const otherSeoFailures = args.seoGate.checks.filter((c) => c.status === "fail" && !REQUIRED_SEO_CHECKS.some((r) => r.id === c.id));
      for (const f of otherSeoFailures) seoProblems.push(`SEO check "${f.id}" failed (${f.detail || "no detail recorded"})`);
      if (seoProblems.length > 0) {
        throw new Error(`SEO gate not passed — delivery refused: ${seoProblems.join("; ")}. Fix the page, re-run the Sniper self-audit and the seo-gaps re-scan, and write back only when the gate passes in full.`);
      }
      // --- 6-Lever gate (blocking, same discipline as the SEO gate) ---
      const leverGate = args.leverGate;
      const leverProblems: string[] = [];
      if (!leverGate.method.includes("6-Lever")) {
        leverProblems.push(`method "${leverGate.method}" does not name the 6-Lever Obsession Audit — the delivered page must be re-audited with the identical 6-Lever method used for the baseline, no substitute scoring`);
      }
      const leverSumTotal = leverSum(leverGate.levers);
      if (leverGate.total !== leverSumTotal) {
        leverProblems.push(`reported total ${leverGate.total} does not equal the sum of the six lever scores (${leverSumTotal}) — report the audit's real numbers`);
      }
      const leverBaseline = parseLeverBaseline(row.leverBaselineJson);
      if (leverBaseline) {
        if (leverGate.originalTotal !== leverBaseline.total) {
          leverProblems.push(`reported originalTotal ${leverGate.originalTotal} does not match the 6-Lever baseline recorded with the brief (${leverBaseline.total}) — report the audit's real numbers`);
        }
        if (leverGate.total < leverBaseline.total) {
          leverProblems.push(`rebuild 6-Lever total ${leverGate.total}/60 is BELOW the original site's baseline ${leverBaseline.total}/60 — a rebuild that converts worse than the site it replaces is not delivered`);
        }
      } else if (isSocial) {
        if (leverGate.originalTotal !== SOCIAL_ABSOLUTE_LEVER_BAR) {
          leverProblems.push(`no-website lane: reported originalTotal ${leverGate.originalTotal} must be the absolute bar ${SOCIAL_ABSOLUTE_LEVER_BAR} — there is no original page, so report the bar, not an invented baseline`);
        }
        if (leverGate.total < SOCIAL_ABSOLUTE_LEVER_BAR) {
          leverProblems.push(`new site 6-Lever total ${leverGate.total}/60 is BELOW the absolute bar ${SOCIAL_ABSOLUTE_LEVER_BAR}/60 for businesses with no prior website — a first website that starts below the bar is not delivered; fix the leaks the audit names and re-audit`);
        }
      }
      for (const key of LEVER_KEYS) {
        const lever = leverGate.levers[key];
        if ((key === "try" || key === "choose") && lever.score < LEVER_MONEY_MIN) {
          leverProblems.push(`${LEVER_LABELS[key]} score ${lever.score}/10 is below ${LEVER_MONEY_MIN} — ${key === "try" ? "TRY is a money lever: no win before the ask, no delivery" : "CHOOSE is a money lever: no ONE obvious first click, no delivery"}`);
        }
        if (lever.score < LEVER_MONEY_MIN && !lever.fix.trim()) {
          leverProblems.push(`${LEVER_LABELS[key]} scored ${lever.score}/10 with no concrete fix recorded — a failing lever must carry its fix in its lever record`);
        }
      }
      if (leverProblems.length > 0) {
        // Ranked fix list — built from the gate record, covering every lever
        // that failed a rule and every lever under 6, so the build loop can
        // fix and re-audit from this refusal alone. It ENDS the error.
        const failing = new Set<LeverKey>();
        for (const key of LEVER_KEYS) if (leverGate.levers[key].score < LEVER_MONEY_MIN) failing.add(key);
        const totalFailed = leverBaseline
          ? leverGate.total < leverBaseline.total
          : isSocial && leverGate.total < SOCIAL_ABSOLUTE_LEVER_BAR;
        if (totalFailed && failing.size === 0) {
          let weakest: LeverKey = "try";
          for (const key of LEVER_KEYS) if (leverGate.levers[key].score < leverGate.levers[weakest].score) weakest = key;
          failing.add(weakest);
        }
        const listedFix = (key: LeverKey) => leverGate.fixes.find((f) => {
          const name = f.lever.trim().toLowerCase();
          return name === key || name === LEVER_LABELS[key].toLowerCase();
        });
        const ordered: LeverKey[] = [];
        for (const f of leverGate.fixes) {
          const key = LEVER_KEYS.find((k) => {
            const name = f.lever.trim().toLowerCase();
            return name === k || name === LEVER_LABELS[k].toLowerCase();
          });
          if (key && failing.has(key) && !ordered.includes(key)) ordered.push(key);
        }
        const priority = (k: LeverKey) => (k === "try" ? 0 : k === "choose" ? 1 : 2);
        const rest = [...failing]
          .filter((k) => !ordered.includes(k))
          .sort((a, b) => priority(a) - priority(b) || leverGate.levers[a].score - leverGate.levers[b].score || LEVER_KEYS.indexOf(a) - LEVER_KEYS.indexOf(b));
        ordered.push(...rest);
        const ranked = ordered.map((key, i) => {
          const listed = listedFix(key);
          const leak = listed?.leak.trim() || leverGate.levers[key].leak;
          const fix = listed?.fix.trim() || leverGate.levers[key].fix.trim() || "(no concrete fix recorded — add the concrete fix to this lever's record and re-audit)";
          return `${i + 1}. ${LEVER_LABELS[key]} ${leverGate.levers[key].score}/10 — ${leak} → ${fix}`;
        }).join("; ");
        const rankedText = ordered.length > 0
          ? `Ranked fixes (Score → Exact Leak → Concrete Fix), highest impact first: ${ranked}`
          : `Ranked fixes (Score → Exact Leak → Concrete Fix), highest impact first: none — no lever scored under ${LEVER_MONEY_MIN}; correct the gate record and re-audit.`;
        throw new Error(`6-Lever gate not passed — delivery refused: ${leverProblems.join("; ")}. Fix the page, re-audit the delivered page with the identical 6-Lever Obsession Audit, and write back only when the gate passes in full. ${rankedText}`);
      }
      if (!row.approvedAt) throw new Error("Rebuild refused: this brief was never approved by the member. A rebuild never starts — and never delivers — before brief approval.");
      if (!["approved", "rebuilding"].includes(row.status)) throw new Error(`Rebuild result refused from status ${row.status}.`);
      const now = new Date();
      await db.update(schema.rebuildRequests).set({
        status: "ready", deliveryUrl: args.deliveryUrl, verifyScore: args.verifyScore,
        verifyNotes: args.verifyNotes, finishGateJson: JSON.stringify(args.finishGate),
        seoGateJson: JSON.stringify(args.seoGate),
        leverGateJson: JSON.stringify(args.leverGate),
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
