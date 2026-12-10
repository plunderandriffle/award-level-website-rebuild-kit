import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

type Studio = ApiResponse<typeof api, "getStudio">;
type Summary = Studio["requests"][number];
type Detail = NonNullable<ApiResponse<typeof api, "getRebuild">["request"]>;

const STATUS: Record<string, { label: string; tone: string }> = {
  "brief-pending": { label: "Capturing & shortlisting…", tone: "bg-amber-100 text-amber-900" },
  "brief-ready": { label: "Brief awaiting your approval", tone: "bg-[var(--accent)] text-[var(--on-accent)]" },
  approved: { label: "Approved — rebuild queued", tone: "bg-emerald-100 text-emerald-900" },
  rebuilding: { label: "Rebuilding…", tone: "bg-amber-100 text-amber-900" },
  ready: { label: "Delivered", tone: "bg-[var(--success)] text-white" },
  failed: { label: "Failed", tone: "bg-red-100 text-red-900" },
  rejected: { label: "Brief rejected", tone: "bg-stone-200 text-stone-700" },
};

function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, tone: "bg-stone-200 text-stone-700" };
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${s.tone}`}>{s.label}</span>;
}

function SourceBadge({ sourceType }: { sourceType: string }) {
  if (sourceType === "social") {
    return <span className="inline-block rounded-full bg-[var(--accent)] px-2.5 py-1 text-xs font-bold text-[var(--on-accent)]">New site — no website yet</span>;
  }
  return <span className="inline-block rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-semibold text-[var(--dim)]">Website rebuild</span>;
}

function SocialLinks({ instagramUrl, facebookUrl, googleUrl, compact }: { instagramUrl: string | null; facebookUrl: string | null; googleUrl: string | null; compact?: boolean }) {
  const links = [
    instagramUrl ? { label: "Instagram", url: instagramUrl } : null,
    facebookUrl ? { label: "Facebook", url: facebookUrl } : null,
    googleUrl ? { label: "Google Business", url: googleUrl } : null,
  ].filter(Boolean) as { label: string; url: string }[];
  if (!links.length) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${compact ? "mt-2" : "mt-3"}`}>
      {links.map((l) => (
        <a key={l.label} href={l.url} target="_blank" rel="noreferrer" aria-label={`Open ${l.label}`}
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold">
          {l.label} ↗
        </a>
      ))}
    </div>
  );
}

function NewSiteSeoBarBlock() {
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">No website yet — no baseline to beat</h3>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-3xl font-bold">80 / 100</span>
        <span className="text-sm font-semibold">Absolute bar for your first site</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed">There's no original site to scan, so there's no score to beat. Instead, your brand-new site is held to a fixed bar: it must score <strong>80 or above</strong> with the same seo-gaps scanner SEO Audit Stage runs — with Sniper's full plumbing (LocalBusiness + FAQPage schema, sitemap.xml, llms.txt, llms-full.txt, robots.txt) — or it isn't delivered.</p>
      <p className="mt-2 text-xs text-[var(--dim)]">Your brief is built from your Instagram, Facebook, and Google Business profiles — only what's actually posted there. Nothing is invented: no menu, prices, hours, or location that your profiles don't show.</p>
    </div>
  );
}

function Palette({ colors }: { colors: string[] }) {
  if (!colors.length) return <p className="text-sm text-[var(--dim)]">No palette recorded.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {colors.map((c, i) => (
        <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-1 pr-2.5 text-xs font-medium">
          <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: c }} aria-hidden />
          {c}
        </span>
      ))}
    </div>
  );
}

type DesignEngineInfo = NonNullable<Detail["designEngine"]>;
type FinishGateInfo = NonNullable<Detail["finishGate"]>;

function DesignEngineProvenance({ de }: { de: DesignEngineInfo }) {
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">Design Engine — what this brief was built from</h3>
      <dl className="mt-2 space-y-1.5 text-sm">
        <div className="flex flex-wrap gap-x-2"><dt className="font-semibold">Contract</dt><dd className="break-all">{de.contractPath}</dd></div>
        <div className="flex flex-wrap gap-x-2"><dt className="font-semibold">Version</dt><dd>{de.contractVersion}</dd></div>
        <div className="flex flex-wrap gap-x-2"><dt className="font-semibold">Trade sheet</dt><dd>{de.tradeSheet || "None covers this niche — master contract discipline only"}</dd></div>
        {(de.displayType || de.bodyType) && (
          <div className="flex flex-wrap gap-x-2"><dt className="font-semibold">Type pairing</dt><dd>{[de.displayType, de.bodyType].filter(Boolean).join(" + ")}</dd></div>
        )}
        {de.heroPattern && <div className="flex flex-wrap gap-x-2"><dt className="font-semibold">Hero pattern</dt><dd>{de.heroPattern}</dd></div>}
      </dl>
      <h4 className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Token palette</h4>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {de.palette.map((t, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-1 pr-2.5 text-xs font-medium" title={t.role || undefined}>
            <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: t.hex }} aria-hidden />
            {t.token} · {t.hex}
          </span>
        ))}
      </div>
      <h4 className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Two-pass critique record</h4>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{de.critiqueNotes}</p>
    </div>
  );
}

function FinishGateRecord({ gate }: { gate: FinishGateInfo }) {
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">Design Engine finish gate — all checks passed before delivery</h3>
      <p className="mt-1.5 text-sm">
        Built from {gate.contractPath} ({gate.contractVersion})
        {gate.tradeSheet ? <> · trade sheet {gate.tradeSheet}</> : null}
      </p>
      {gate.kitComponents.length > 0 && (
        <p className="mt-1 text-sm"><span className="font-semibold">Kit components used:</span> {gate.kitComponents.join(", ")}</p>
      )}
      <ul className="mt-2.5 space-y-2">
        {gate.checks.map((c, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className={`mt-0.5 inline-block shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${c.status === "pass" ? "bg-[var(--success)] text-white" : "bg-[var(--danger)] text-white"}`}>
              {c.status === "pass" ? "PASS" : "FAIL"}
            </span>
            <span className="text-sm">
              <span className="font-semibold">{c.label}</span>
              {c.detail && <span className="block text-[var(--dim)]">{c.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type SeoBaselineInfo = NonNullable<Detail["originalSeo"]>;
type SeoGateInfo = NonNullable<Detail["seoGate"]>;

const SEO_CATEGORIES: { key: keyof SeoBaselineInfo["categoryScores"]; label: string }[] = [
  { key: "technical", label: "Technical" },
  { key: "content", label: "Content" },
  { key: "aiReadiness", label: "AI Readiness" },
  { key: "local", label: "Local" },
  { key: "performance", label: "Performance" },
];

function SeoCategoryBars({ scores }: { scores: SeoBaselineInfo["categoryScores"] }) {
  return (
    <div className="mt-2 space-y-1.5">
      {SEO_CATEGORIES.map(({ key, label }) => (
        <div key={key} className="flex items-center gap-3 text-sm">
          <span className="w-28 shrink-0 font-medium">{label}</span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]" aria-hidden>
            <span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.max(0, Math.min(100, scores[key]))}%` }} />
          </span>
          <span className="w-10 shrink-0 text-right font-semibold">{scores[key]}</span>
        </div>
      ))}
    </div>
  );
}

function SeoBaselineBlock({ seo }: { seo: SeoBaselineInfo }) {
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">Your current site's SEO baseline — the bar your rebuild must clear</h3>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-3xl font-bold">{seo.score} / 100</span>
        <span className="text-sm font-semibold">Grade {seo.grade}</span>
        <span className="text-sm text-[var(--dim)]">
          {seo.checksSummary.passed} passed · {seo.checksSummary.warned} warned · {seo.checksSummary.failed} failed of {seo.checksSummary.measured} measured
        </span>
      </div>
      <SeoCategoryBars scores={seo.categoryScores} />
      {seo.limited && <p className="mt-2 text-sm text-[var(--dim)]">This scan ran in limited mode — the site limited what the scanner could read, so some checks are unmeasured rather than passed or failed.</p>}
      {seo.topGaps.length > 0 && (
        <>
          <h4 className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Headline gaps the rebuild must fix</h4>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">
            {seo.topGaps.map((g, i) => <li key={i}>{g}</li>)}
          </ul>
        </>
      )}
      <p className="mt-2 text-xs text-[var(--dim)]">Measured with the house seo-gaps scanner — the same scanner SEO Audit Stage runs. Your redesign is not delivered unless its re-scan scores at or above this baseline.</p>
    </div>
  );
}

function SeoGateRecord({ gate, isSocial }: { gate: SeoGateInfo; isSocial?: boolean }) {
  const delta = gate.rebuildScore - gate.originalScore;
  const files: { label: string; present: boolean }[] = [
    { label: "sitemap.xml", present: gate.companionFiles.sitemapXml },
    { label: "llms.txt", present: gate.companionFiles.llmsTxt },
    { label: "llms-full.txt", present: gate.companionFiles.llmsFullTxt },
    { label: "robots.txt", present: gate.companionFiles.robotsTxt },
  ];
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">SEO gate — passed before delivery (Website Sniper build engine)</h3>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--dim)]">{isSocial ? "Absolute bar — no website before" : "Your original site"}</p>
          <p className="font-display text-2xl font-bold">{gate.originalScore} / 100</p>
        </div>
        <span aria-hidden className="text-xl text-[var(--dim)]">→</span>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--dim)]">{isSocial ? "Your first website" : "Your redesign"}</p>
          <p className="font-display text-2xl font-bold">{gate.rebuildScore} / 100 · {gate.rebuildGrade}</p>
        </div>
        <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${delta >= 0 ? "bg-[var(--success)] text-white" : "bg-[var(--danger)] text-white"}`}>
          {isSocial ? (delta >= 0 ? `+${delta} above the bar` : `${delta} vs the bar`) : (delta >= 0 ? `+${delta} vs your original` : `${delta} vs your original`)}
        </span>
      </div>
      <SeoCategoryBars scores={gate.categoryScores} />
      <h4 className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Sniper companion files shipped</h4>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {files.map((f) => (
          <span key={f.label} className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${f.present ? "bg-[var(--success)] text-white" : "bg-[var(--danger)] text-white"}`}>
            {f.label} {f.present ? "✓" : "✗ missing"}
          </span>
        ))}
      </div>
      {gate.schemaTypes.length > 0 && (
        <p className="mt-2.5 text-sm"><span className="font-semibold">Structured data:</span> {gate.schemaTypes.join(", ")}</p>
      )}
      <ul className="mt-2.5 space-y-2">
        {gate.checks.map((c, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className={`mt-0.5 inline-block shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${c.status === "pass" ? "bg-[var(--success)] text-white" : "bg-[var(--danger)] text-white"}`}>
              {c.status === "pass" ? "PASS" : "FAIL"}
            </span>
            <span className="text-sm">
              <span className="font-semibold">{c.label}</span>
              {c.detail && <span className="block text-[var(--dim)]">{c.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-[var(--dim)]">Built with {gate.buildEngine} and re-scanned with the house seo-gaps scanner — the same scanner SEO Audit Stage runs. {isSocial ? "A score below the 80-point absolute bar, a missing companion file, or missing LocalBusiness / FAQPage schema blocks delivery." : "A score below your original, a missing companion file, or missing LocalBusiness / FAQPage schema blocks delivery."}</p>
    </div>
  );
}

type LeverBaselineInfo = NonNullable<Detail["originalLevers"]>;
type LeverGateInfo = NonNullable<Detail["leverGate"]>;
type LeverSet = LeverBaselineInfo["levers"];
type LeverKey = keyof LeverSet;

const LEVERS: { key: LeverKey; label: string }[] = [
  { key: "try", label: "TRY — win them in 30 seconds" },
  { key: "choose", label: "CHOOSE — automatic first click" },
  { key: "want", label: "WANT — dopamine & stair-stepping" },
  { key: "return", label: "RETURN — bring them back" },
  { key: "stay", label: "STAY — leaving feels like a loss" },
  { key: "show", label: "SHOW — users as free marketing" },
];

function LeverBar({ label, score }: { label: string; score: number }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-36 shrink-0 font-medium">{label}</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]" aria-hidden>
        <span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.max(0, Math.min(100, score * 10))}%` }} />
      </span>
      <span className="w-10 shrink-0 text-right font-semibold">{score} / 10</span>
    </div>
  );
}

function LeverBaselineBlock({ audit }: { audit: LeverBaselineInfo }) {
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">Your current site's 6-Lever baseline — the conversion bar your rebuild must clear</h3>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-3xl font-bold">{audit.total} / 60</span>
        <span className="text-sm font-semibold">6-Lever Obsession Audit</span>
      </div>
      <p className="mt-1.5 text-sm"><span className="font-semibold">The ONE action this page wants a cold stranger to take:</span> {audit.oneAction}</p>
      <div className="mt-3 space-y-3">
        {LEVERS.map(({ key, label }) => {
          const lever = audit.levers[key];
          return (
            <div key={key}>
              <LeverBar label={label} score={lever.score} />
              <p className="mt-1 pl-0 text-sm text-[var(--dim)] sm:pl-[9.75rem]"><span className="font-semibold text-[var(--text)]">Evidence:</span> {lever.evidence}</p>
              <p className="pl-0 text-sm text-[var(--dim)] sm:pl-[9.75rem]"><span className="font-semibold text-[var(--text)]">Leak:</span> {lever.leak}</p>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-[var(--dim)]">Audited as a cold, impatient first-time stranger with the 6-Lever Obsession Audit — every score carries its measured evidence and exact leak, never a bare number. Your redesign is not delivered unless its re-audit totals at or above this baseline AND clears TRY ≥ 6 and CHOOSE ≥ 6.</p>
    </div>
  );
}

function NewSiteLeverBarBlock() {
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">No website yet — no 6-Lever baseline to beat</h3>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-3xl font-bold">36 / 60</span>
        <span className="text-sm font-semibold">Absolute 6-Lever bar for your first site</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed">There's no page to audit, so there's no baseline. Instead, your brand-new site is audited at delivery with the 6-Lever Obsession Audit and must total <strong>36 or above out of 60</strong>, with <strong>TRY ≥ 6</strong> (a win before any ask) and <strong>CHOOSE ≥ 6</strong> (one obvious first click) — or it isn't delivered.</p>
    </div>
  );
}

function LeverGateRecord({ gate, baseline, isSocial }: { gate: LeverGateInfo; baseline: LeverBaselineInfo | null; isSocial?: boolean }) {
  const delta = gate.total - gate.originalTotal;
  const underSix = LEVERS.filter(({ key }) => gate.levers[key].score < 6);
  const rankedKeys: LeverKey[] = [];
  for (const f of gate.fixes) {
    const match = underSix.find(({ key, label }) => f.lever.trim().toLowerCase() === key || f.lever.trim().toLowerCase() === label.split(" ")[0]?.toLowerCase());
    if (match && !rankedKeys.includes(match.key)) rankedKeys.push(match.key);
  }
  for (const { key } of underSix) if (!rankedKeys.includes(key)) rankedKeys.push(key);
  const rankedFixes = rankedKeys.map((key) => {
    const label = LEVERS.find((l) => l.key === key)?.label ?? key;
    const listed = gate.fixes.find((f) => f.lever.trim().toLowerCase() === key || f.lever.trim().toLowerCase() === label.split(" ")[0]?.toLowerCase());
    return {
      key,
      label,
      score: gate.levers[key].score,
      leak: listed?.leak || gate.levers[key].leak,
      fix: listed?.fix || gate.levers[key].fix,
    };
  });
  return (
    <div className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--dim)]">6-Lever gate — passed before delivery (6-Lever Obsession Audit)</h3>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--dim)]">{isSocial ? "Absolute bar — no website before" : "Your original site"}</p>
          <p className="font-display text-2xl font-bold">{gate.originalTotal} / 60</p>
        </div>
        <span aria-hidden className="text-xl text-[var(--dim)]">→</span>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--dim)]">{isSocial ? "Your first website" : "Your redesign"}</p>
          <p className="font-display text-2xl font-bold">{gate.total} / 60</p>
        </div>
        <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${delta >= 0 ? "bg-[var(--success)] text-white" : "bg-[var(--danger)] text-white"}`}>
          {isSocial ? (delta >= 0 ? `+${delta} above the bar` : `${delta} vs the bar`) : (delta >= 0 ? `+${delta} vs your original` : `${delta} vs your original`)}
        </span>
      </div>
      <div className="mt-3 space-y-3">
        {LEVERS.map(({ key, label }) => {
          const lever = gate.levers[key];
          const original = baseline?.levers[key];
          return (
            <div key={key}>
              {original && <LeverBar label={`${label} — original`} score={original.score} />}
              <LeverBar label={original ? `${label} — redesign` : label} score={lever.score} />
              <p className="mt-1 pl-0 text-sm text-[var(--dim)] sm:pl-[9.75rem]"><span className="font-semibold text-[var(--text)]">Evidence:</span> {lever.evidence}</p>
              <p className="pl-0 text-sm text-[var(--dim)] sm:pl-[9.75rem]"><span className="font-semibold text-[var(--text)]">Leak:</span> {lever.leak}</p>
              {lever.score < 6 && lever.fix && <p className="pl-0 text-sm text-[var(--dim)] sm:pl-[9.75rem]"><span className="font-semibold text-[var(--text)]">Fix applied:</span> {lever.fix}</p>}
            </div>
          );
        })}
      </div>
      {rankedFixes.length > 0 && (
        <>
          <h4 className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Ranked fixes recorded for the levers under 6</h4>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-sm">
            {rankedFixes.map((f) => (
              <li key={f.key}><span className="font-semibold">{f.label.split(" ")[0]} {f.score}/10</span> — {f.leak}{f.fix ? <> → {f.fix}</> : null}</li>
            ))}
          </ol>
        </>
      )}
      <p className="mt-2 text-xs text-[var(--dim)]">Re-audited as a cold, impatient first-time stranger with the identical 6-Lever Obsession Audit used for the baseline. {isSocial ? "A total below the 36/60 absolute bar, or TRY or CHOOSE under 6, blocks delivery." : "A total below your original, or TRY or CHOOSE under 6, blocks delivery."}</p>
    </div>
  );
}

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  try { return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); } catch { return ""; }
}

export function App() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mode, setMode] = useState<"website" | "social">("website");
  const [siteUrl, setSiteUrl] = useState("");
  const [niche, setNiche] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [googleUrl, setGoogleUrl] = useState("");
  const [location, setLocation] = useState("");
  const [businessNotes, setBusinessNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const studio = useQuery({ queryKey: ["studio"], queryFn: () => api.getStudio({}) });
  const detail = useQuery({
    queryKey: ["rebuild", selectedId],
    queryFn: () => api.getRebuild({ id: selectedId as number }),
    enabled: selectedId != null,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["studio"] });
    if (selectedId != null) queryClient.invalidateQueries({ queryKey: ["rebuild", selectedId] });
  };

  const submit = useMutation({
    mutationFn: async () => await api.submitRebuild({ siteUrl: siteUrl.trim(), niche: niche.trim() }),
    onSuccess: (r) => {
      setSiteUrl(""); setNiche(""); setFormError("");
      setNotice(r.dispatched
        ? "Submitted — your site is being captured and matched against Awwwards winners in your niche. Your brief will appear here for approval before any rebuild starts."
        : "Submitted and queued — your brief will appear here for approval before any rebuild starts.");
      invalidate();
      setSelectedId(r.id);
    },
    onError: (e) => setFormError(e instanceof Error ? e.message : "Could not submit. Please try again."),
  });

  const submitSocial = useMutation({
    mutationFn: async () => await api.submitSocialBuild({
      businessName: businessName.trim(), niche: niche.trim(),
      instagramUrl: instagramUrl.trim(), facebookUrl: facebookUrl.trim(), googleUrl: googleUrl.trim(),
      location: location.trim(), businessNotes: businessNotes.trim(),
    }),
    onSuccess: (r) => {
      setBusinessName(""); setNiche(""); setInstagramUrl(""); setFacebookUrl(""); setGoogleUrl(""); setLocation(""); setBusinessNotes(""); setFormError("");
      setNotice(r.dispatched
        ? "Submitted — your Instagram & Facebook are being captured and matched against Awwwards winners in your niche. Your brief for a brand-new site will appear here for approval before any build starts."
        : "Submitted and queued — your brief for a brand-new site will appear here for approval before any build starts.");
      invalidate();
      setSelectedId(r.id);
    },
    onError: (e) => setFormError(e instanceof Error ? e.message : "Could not submit. Please try again."),
  });

  const approve = useMutation({
    mutationFn: async (id: number) => await api.approveBrief({ id, note: "" }),
    onSuccess: () => { setNotice("Brief approved — your build is underway. The finished site will be delivered here with its verify score."); invalidate(); },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not approve the brief."),
  });
  const reject = useMutation({
    mutationFn: async (id: number) => await api.rejectBrief({ id, reason: "" }),
    onSuccess: () => { setNotice("Brief rejected. No site will be built from it — submit again any time for a fresh brief."); invalidate(); },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not reject the brief."),
  });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.removeRebuild({ id }),
    onSuccess: () => { setSelectedId(null); setNotice("Project removed."); invalidate(); },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not remove this project."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "website") {
      if (!siteUrl.trim()) { setFormError("Enter your website URL."); return; }
      if (!niche.trim()) { setFormError("Enter your niche — e.g. wedding photography, dental clinic, coffee roastery."); return; }
      setFormError("");
      submit.mutate();
    } else {
      if (!businessName.trim()) { setFormError("Enter your business name — e.g. Rolling Tacos, Bloom & Co."); return; }
      if (!niche.trim()) { setFormError("Enter what kind of business it is — e.g. food truck — tacos & burritos, mobile coffee, bakery stall."); return; }
      if (!instagramUrl.trim() && !facebookUrl.trim()) { setFormError("Add at least one social profile — your Instagram or Facebook link or @handle. That's what your new site is built from."); return; }
      setFormError("");
      submitSocial.mutate();
    }
  };

  const selected: Detail | null = detail.data?.request ?? null;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-3xl px-4 pb-10 pt-5">
        {selectedId == null ? (
          <>
            <header className="mb-5">
              <h1 className="font-display text-4xl font-semibold leading-tight">Your site, rebuilt to award standard — or your first site, built from social.</h1>
              <p className="mt-2 text-base text-[var(--dim)]">
                Have a website? Submit it and your niche — you get it captured and band-mapped beside 3 shortlisted
                Awwwards references, with a cited brief to approve before any rebuild starts, and your redesign held
                to your current SEO score and your current 6-Lever total (with TRY and CHOOSE at 6 or above). <strong className="text-[var(--text)]">No website yet?</strong> Like a food truck
                living on Instagram &amp; Facebook — give us those profiles instead. We build your brief from what's
                actually posted there, and your first site is held to an absolute 80/100 SEO bar and a 36/60 6-Lever bar.
              </p>
            </header>

            {studio.data && (
              <section aria-label="Studio stats" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                  { label: "Total projects", value: studio.data.stats.total },
                  { label: "New sites (no website)", value: studio.data.stats.newSites },
                  { label: "Briefs awaiting approval", value: studio.data.stats.awaitingApproval },
                  { label: "In progress", value: studio.data.stats.inProgress },
                  { label: "Delivered", value: studio.data.stats.delivered },
                ].map((t) => (
                  <div key={t.label} className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4">
                    <p className="font-display text-3xl font-semibold">{t.value}</p>
                    <p className="mt-1 text-xs font-medium uppercase tracking-wide text-[var(--dim)]">{t.label}</p>
                  </div>
                ))}
              </section>
            )}

            <section className="mb-5 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="font-display text-2xl font-semibold">{mode === "website" ? "Start a rebuild" : "Start your first website"}</h2>
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-[12px] bg-[var(--surface-alt)] p-1.5" role="group" aria-label="Do you have a website">
                <button type="button" onClick={() => { setMode("website"); setFormError(""); }} aria-label="I have a website" aria-pressed={mode === "website"}
                  className={`rounded-[10px] px-3 py-2.5 text-sm font-bold ${mode === "website" ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--text)]"}`}>
                  I have a website
                </button>
                <button type="button" onClick={() => { setMode("social"); setFormError(""); }} aria-label="No website yet — I have Instagram and Facebook" aria-pressed={mode === "social"}
                  className={`rounded-[10px] px-3 py-2.5 text-sm font-bold ${mode === "social" ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--text)]"}`}>
                  No website yet
                </button>
              </div>
              {mode === "social" && (
                <p className="mt-3 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm leading-relaxed">
                  <strong>Built for businesses that live on social</strong> — food trucks, market stalls, mobile services, creators-turned-shops. No website needed: paste your Instagram and/or Facebook, and your brief is captured from what's actually posted there — menu, story, where to find you. Add your Google Business link if you have one.
                </p>
              )}
              <form onSubmit={onSubmit} className="mt-4 space-y-3">
                {mode === "website" ? (
                  <>
                    <div>
                      <label htmlFor="site-url" className="mb-1 block text-sm font-semibold">Your website URL</label>
                      <input id="site-url" {...FIELDS.submitRebuild.siteUrl} value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)}
                        placeholder="yoursite.com" autoComplete="url" inputMode="url"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                    <div>
                      <label htmlFor="niche" className="mb-1 block text-sm font-semibold">Your niche</label>
                      <input id="niche" {...FIELDS.submitRebuild.niche} value={niche} onChange={(e) => setNiche(e.target.value)}
                        placeholder="e.g. wedding photography, dental clinic, coffee roastery"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label htmlFor="business-name" className="mb-1 block text-sm font-semibold">Business name</label>
                      <input id="business-name" {...FIELDS.submitSocialBuild.businessName} value={businessName} onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="e.g. Rolling Tacos, Smokin' Joe's BBQ Truck"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                    <div>
                      <label htmlFor="niche-social" className="mb-1 block text-sm font-semibold">What kind of business?</label>
                      <input id="niche-social" {...FIELDS.submitSocialBuild.niche} value={niche} onChange={(e) => setNiche(e.target.value)}
                        placeholder="e.g. food truck — tacos & burritos, mobile coffee, bakery"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                    <div>
                      <label htmlFor="instagram-url" className="mb-1 block text-sm font-semibold">Instagram <span className="font-normal text-[var(--dim)]">— link or @handle</span></label>
                      <input id="instagram-url" {...FIELDS.submitSocialBuild.instagramUrl} value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)}
                        placeholder="@rollingtacos or instagram.com/rollingtacos" autoComplete="url"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                    <div>
                      <label htmlFor="facebook-url" className="mb-1 block text-sm font-semibold">Facebook <span className="font-normal text-[var(--dim)]">— link or page name</span></label>
                      <input id="facebook-url" {...FIELDS.submitSocialBuild.facebookUrl} value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)}
                        placeholder="facebook.com/rollingtacos" autoComplete="url"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                    <div>
                      <label htmlFor="google-url" className="mb-1 block text-sm font-semibold">Google Business / Maps link <span className="font-normal text-[var(--dim)]">— optional, if you have one</span></label>
                      <input id="google-url" {...FIELDS.submitSocialBuild.googleUrl} value={googleUrl} onChange={(e) => setGoogleUrl(e.target.value)}
                        placeholder="Paste your Google Business profile link" autoComplete="url" inputMode="url"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                    <div>
                      <label htmlFor="location" className="mb-1 block text-sm font-semibold">City / where you operate <span className="font-normal text-[var(--dim)]">— optional</span></label>
                      <input id="location" {...FIELDS.submitSocialBuild.location} value={location} onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Austin, TX — downtown & East Side markets"
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                    <div>
                      <label htmlFor="business-notes" className="mb-1 block text-sm font-semibold">What should the site highlight? <span className="font-normal text-[var(--dim)]">— optional</span></label>
                      <textarea id="business-notes" {...FIELDS.submitSocialBuild.businessNotes} value={businessNotes} onChange={(e) => setBusinessNotes(e.target.value)} rows={3}
                        placeholder="e.g. Known for birria tacos, weekend markets, we take catering bookings — only add what's true; the brief sticks to what's on your profiles plus this."
                        className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base outline-none focus:border-[var(--accent)]" />
                    </div>
                  </>
                )}
                {formError && <p role="alert" className="text-sm font-medium text-[var(--danger)]">{formError}</p>}
                <button type="submit" disabled={submit.isPending || submitSocial.isPending} aria-label={mode === "website" ? "Rebuild my website" : "Build my first website"}
                  className="w-full rounded-[12px] bg-[var(--accent)] px-5 py-3.5 text-base font-bold text-[var(--on-accent)] disabled:opacity-60">
                  {(submit.isPending || submitSocial.isPending) ? "Submitting…" : (mode === "website" ? "Rebuild my website" : "Build my first website")}
                </button>
              </form>
              <div className="mt-4 space-y-1.5 text-sm text-[var(--dim)]">
                <p><strong className="text-[var(--text)]">Inspiration only.</strong> Your site is an original design inspired by the references — never a copy of a winner's design, and no Awwwards screenshots or assets are republished. Awwwards content remains its creators' property.</p>
                <p><strong className="text-[var(--text)]">Nothing goes live.</strong> The delivered site is a page you review here. Nothing is published, posted, or sent from this Space.</p>
                <p><strong className="text-[var(--text)]">Your approval gates the build.</strong> No build starts until you approve the brief.</p>
                <p><strong className="text-[var(--text)]">No website? No problem.</strong> If you only have Instagram &amp; Facebook — like a food truck — switch to “No website yet” above. Your capture comes from those profiles (plus Google Business if you have it), only what's actually posted. No menu, prices, hours, or location is invented.</p>
                <p><strong className="text-[var(--text)]">Design Engine, wired in.</strong> Briefs record the contract, trade sheet, and token palette they were built from, and no site is delivered until its finish gate (five-width render check, WCAG AA contrast, axe-core) passes in full. The record sits next to the verify score.</p>
                <p><strong className="text-[var(--text)]">Sniper builds it, SEO gates it.</strong> Every site is built with Website Sniper — LocalBusiness + FAQPage structured data, sitemap.xml, llms.txt, llms-full.txt, and a robots.txt that welcomes AI crawlers. Before delivery it's re-scanned with the same seo-gaps scanner SEO Audit Stage runs: rebuilds must score at or above your current site; first sites (no website yet) must clear the absolute 80/100 bar. Missing files or schema also block delivery.</p>
                <p><strong className="text-[var(--text)]">The 6-Lever gate.</strong> Your current site is also scored as a cold stranger sees it — TRY, CHOOSE, WANT, RETURN, STAY, SHOW, each 1–10 with the exact leak written beside it. Before delivery the new site is re-audited the same way: its total must not fall below your current site's (first sites must clear 36/60), and TRY and CHOOSE — the money levers — must each reach 6, or delivery is refused with a ranked fix list.</p>
              </div>
            </section>

            {notice && <p role="status" className="mb-4 rounded-[12px] bg-[var(--notice)] px-4 py-3 text-sm font-medium">{notice}</p>}

            <section aria-label="Your projects">
              <h2 className="font-display mb-3 text-2xl font-semibold">Your projects</h2>
              {studio.isPending && <p className="text-sm text-[var(--dim)]">Loading…</p>}
              {studio.error && <p className="text-sm text-[var(--danger)]">Could not load your projects. Pull to refresh or reopen the Space.</p>}
              {studio.data && studio.data.requests.length === 0 && (
                <div className="rounded-[16px] border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center">
                  <p className="font-display text-xl font-semibold">No projects yet</p>
                  <p className="mt-1 text-sm text-[var(--dim)]">Submit your site above — or, if you have no website, your Instagram &amp; Facebook — and your capture, 3 Awwwards references, and cited brief will appear here.</p>
                </div>
              )}
              <div className="space-y-3">
                {studio.data?.requests.map((r: Summary) => {
                  const isSocial = r.sourceType === "social";
                  const title = isSocial ? (r.businessName || r.siteUrl) : r.siteUrl;
                  return (
                  <button key={r.id} type="button" onClick={() => { setSelectedId(r.id); setNotice(""); }} aria-label={`Open ${isSocial ? "new site" : "rebuild"} for ${title}`}
                    className="block w-full rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{title}</p>
                        <p className="text-sm text-[var(--dim)]">{r.niche}{r.location ? ` · ${r.location}` : ""} · {fmtDate(r.created_at)}</p>
                        {!isSocial && <p className="truncate text-xs text-[var(--dim)]">{r.siteUrl}</p>}
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <StatusPill status={r.status} />
                        <SourceBadge sourceType={r.sourceType} />
                      </div>
                    </div>
                    {isSocial && <SocialLinks instagramUrl={r.instagramUrl} facebookUrl={r.facebookUrl} googleUrl={r.googleUrl} compact />}
                    {r.status === "ready" && (
                      <p className="mt-2 text-sm font-semibold text-emerald-800">Verify score: {r.verifyScore ?? "—"} / 100</p>
                    )}
                    {r.originalSeoScore != null && (
                      <p className="mt-1 text-sm text-[var(--dim)]">
                        SEO: your original scored {r.originalSeoScore} / 100
                        {r.rebuildSeoScore != null && <> · redesign scored {r.rebuildSeoScore} / 100</>}
                      </p>
                    )}
                    {isSocial && r.rebuildSeoScore != null && (
                      <p className="mt-1 text-sm text-[var(--dim)]">SEO: first site scored {r.rebuildSeoScore} / 100 · bar was 80 / 100</p>
                    )}
                    {isSocial && r.rebuildSeoScore == null && r.status !== "ready" && (
                      <p className="mt-1 text-sm text-[var(--dim)]">SEO: no baseline — first site must clear 80 / 100</p>
                    )}
                    {r.originalLeverTotal != null && (
                      <p className="mt-1 text-sm text-[var(--dim)]">
                        6-Lever: your original scored {r.originalLeverTotal} / 60
                        {r.rebuildLeverTotal != null && <> · redesign scored {r.rebuildLeverTotal} / 60</>}
                      </p>
                    )}
                    {isSocial && r.rebuildLeverTotal != null && (
                      <p className="mt-1 text-sm text-[var(--dim)]">6-Lever: first site scored {r.rebuildLeverTotal} / 60 · bar was 36 / 60</p>
                    )}
                    {isSocial && r.rebuildLeverTotal == null && r.status !== "ready" && (
                      <p className="mt-1 text-sm text-[var(--dim)]">6-Lever: no baseline — first site must clear 36 / 60 with TRY &amp; CHOOSE ≥ 6</p>
                    )}
                  </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setSelectedId(null)} aria-label="Back to all projects"
              className="mb-4 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold">← All projects</button>

            {detail.isPending && <p className="text-sm text-[var(--dim)]">Loading…</p>}
            {detail.error && <p className="text-sm text-[var(--danger)]">Could not load this project.</p>}
            {selected && (
              <article>
                <header className="mb-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h1 className="break-all font-display text-3xl font-semibold leading-tight">{selected.sourceType === "social" ? (selected.businessName || selected.siteUrl) : selected.siteUrl}</h1>
                      <p className="mt-1 text-sm text-[var(--dim)]">{selected.niche}{selected.location ? ` · ${selected.location}` : ""} · Submitted {fmtDate(selected.created_at)}</p>
                      {selected.sourceType !== "social" && <p className="mt-0.5 break-all text-xs text-[var(--dim)]">{selected.siteUrl}</p>}
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusPill status={selected.status} />
                      <SourceBadge sourceType={selected.sourceType} />
                    </div>
                  </div>
                  {selected.sourceType === "social" && (
                    <>
                      <SocialLinks instagramUrl={selected.instagramUrl} facebookUrl={selected.facebookUrl} googleUrl={selected.googleUrl} />
                      {selected.businessNotes && <p className="mt-3 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm"><span className="font-semibold">What you asked to highlight: </span>{selected.businessNotes}</p>}
                    </>
                  )}
                </header>

                {notice && <p role="status" className="mb-4 rounded-[12px] bg-[var(--notice)] px-4 py-3 text-sm font-medium">{notice}</p>}

                {selected.status === "brief-pending" && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                    <h2 className="font-display text-2xl font-semibold">Your brief is being built</h2>
                    <p className="mt-2 text-sm text-[var(--dim)]">{selected.sourceType === "social"
                      ? "Your Instagram & Facebook are being captured — menu, story, and where to find you, only from what's actually posted — and 3 Awwwards winners in your niche are being shortlisted with their full design DNA. When the cited brief for your first website lands, it appears here for your approval — nothing builds before that."
                      : "Your site is being captured and band-mapped, and 3 Awwwards winners in your niche are being shortlisted with their full design DNA. When the cited brief lands, it appears here for your approval — nothing rebuilds before that."}</p>
                  </section>
                )}

                {selected.status === "failed" && (
                  <section className="mb-4 rounded-[16px] border border-red-200 bg-red-50 p-5">
                    <h2 className="font-display text-2xl font-semibold text-red-900">This one hit a wall</h2>
                    <p className="mt-2 text-sm text-red-900">{selected.failureReason ?? "The work failed without a recorded reason."}</p>
                    <p className="mt-2 text-sm text-red-900">Remove it below and submit again — a fresh brief starts from your real {selected.sourceType === "social" ? "social profiles" : "site"}.</p>
                  </section>
                )}

                {selected.capture && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5" aria-label={selected.sourceType === "social" ? "Your business, captured from social" : "Your site capture"}>
                    <h2 className="font-display text-2xl font-semibold">{selected.sourceType === "social" ? "Your business, captured from social" : "Your site, captured"}</h2>
                    {selected.capture.summary && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{selected.capture.summary}</p>}
                    <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-[var(--dim)]">{selected.sourceType === "social" ? "Proposed site bands — from your posts" : "Band map"}</h3>
                    {selected.capture.sections.length === 0
                      ? <p className="mt-1 text-sm text-[var(--dim)]">No sections recorded.</p>
                      : <ol className="mt-2 space-y-2">
                          {selected.capture.sections.map((s, i) => (
                            <li key={i} className="rounded-[12px] bg-[var(--surface-alt)] px-3.5 py-2.5">
                              <p className="text-sm font-bold">{i + 1}. {s.name}</p>
                              {s.heading && <p className="font-display text-lg italic leading-snug">“{s.heading}”</p>}
                              {s.notes && <p className="mt-0.5 text-sm text-[var(--dim)]">{s.notes}</p>}
                            </li>
                          ))}
                        </ol>}
                    <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-[var(--dim)]">Palette</h3>
                    <div className="mt-2"><Palette colors={selected.capture.palette} /></div>
                    <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-[var(--dim)]">{selected.sourceType === "social" ? "Social presence notes" : "Stack notes"}</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{selected.capture.stackNotes || "Not recorded."}</p>
                    {selected.originalSeo
                      ? <SeoBaselineBlock seo={selected.originalSeo} />
                      : selected.sourceType === "social"
                        ? <NewSiteSeoBarBlock />
                        : <p className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--dim)]">This brief predates the SEO gate wiring — no seo-gaps baseline was recorded for your original site, so there is no measured bar on file for it.</p>}
                    {selected.originalLevers
                      ? <LeverBaselineBlock audit={selected.originalLevers} />
                      : selected.sourceType === "social"
                        ? <NewSiteLeverBarBlock />
                        : <p className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--dim)]">This brief predates the 6-Lever wiring — no 6-Lever record was recorded for your original site, so there is no measured conversion bar on file for it.</p>}
                  </section>
                )}

                {selected.references.length > 0 && (
                  <section className="mb-4" aria-label="Shortlisted Awwwards references">
                    <h2 className="font-display mb-3 text-2xl font-semibold">Shortlisted references</h2>
                    <p className="mb-3 text-sm text-[var(--dim)]">Real Awwwards winners in your niche — inspiration for an original {selected.sourceType === "social" ? "first website" : "redesign"}, never a template to copy.</p>
                    <div className="space-y-3">
                      {selected.references.map((ref, i) => (
                        <div key={i} className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                          <p className="font-display text-xl font-semibold">{ref.title}</p>
                          {ref.awards && <p className="mt-1 text-sm font-semibold text-[var(--accent)]">{ref.awards}</p>}
                          <div className="mt-3"><Palette colors={ref.palette} /></div>
                          {ref.stack && <><h3 className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Stack</h3><p className="mt-0.5 whitespace-pre-wrap text-sm">{ref.stack}</p></>}
                          {ref.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--dim)]">{ref.notes}</p>}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {ref.url && <a href={ref.url} target="_blank" rel="noreferrer" aria-label={`Visit ${ref.title}`} className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">Visit site</a>}
                            {ref.sourceUrl && <a href={ref.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Award source for ${ref.title}`} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold">Award source</a>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {selected.briefText && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5" aria-label="Design brief">
                    <h2 className="font-display text-2xl font-semibold">Your design brief</h2>
                    <p className="mt-1 text-sm text-[var(--dim)]">Built to the Design Engine contract, with each reference cited where its design DNA informs a decision.</p>
                    <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{selected.briefText}</div>
                    {selected.designEngine
                      ? <DesignEngineProvenance de={selected.designEngine} />
                      : <p className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--dim)]">This brief predates the Design Engine wiring — no contract, trade-sheet, or critique provenance was recorded for it.</p>}
                  </section>
                )}

                {selected.status === "brief-ready" && (
                  <section className="mb-4 rounded-[16px] border-2 border-[var(--accent)] bg-[var(--surface)] p-5" aria-label="Approve the brief">
                    <h2 className="font-display text-2xl font-semibold">Approve this brief?</h2>
                    <p className="mt-1 text-sm text-[var(--dim)]">{selected.sourceType === "social"
                      ? "Approving starts the build — your first website, built to this brief with Website Sniper, delivered only when it passes all three gates: the Design Engine finish gate, the SEO gate (at or above the absolute 80/100 bar, companion files and schema in place), and the 6-Lever gate (total at or above 36/60, TRY and CHOOSE each at or above 6). Rejecting it builds nothing."
                      : "Approving starts the rebuild — an original redesign built to this brief with Website Sniper, delivered only when it passes all three gates: the Design Engine finish gate, the SEO gate (at or above your current site's score, companion files and schema in place), and the 6-Lever gate (total at or above your current site's, TRY and CHOOSE each at or above 6). Rejecting it builds nothing."}</p>
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <button type="button" disabled={approve.isPending} onClick={() => approve.mutate(selected.id)} aria-label={selected.sourceType === "social" ? "Approve brief and start my first website build" : "Approve brief and start rebuild"}
                        className="flex-1 rounded-[12px] bg-[var(--accent)] px-5 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-60">
                        {approve.isPending ? "Approving…" : (selected.sourceType === "social" ? "Approve brief — build my first website" : "Approve brief — start my rebuild")}
                      </button>
                      <button type="button" disabled={reject.isPending} onClick={() => reject.mutate(selected.id)} aria-label="Reject this brief"
                        className="rounded-[12px] border border-[var(--border)] px-5 py-3 text-base font-semibold disabled:opacity-60">
                        Reject brief
                      </button>
                    </div>
                  </section>
                )}

                {(selected.status === "approved" || selected.status === "rebuilding") && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                    <h2 className="font-display text-2xl font-semibold">{selected.sourceType === "social" ? "Your first website is underway" : "Rebuild underway"}</h2>
                    <p className="mt-1 text-sm text-[var(--dim)]">Approved {fmtDate(selected.approved_at)}. Your {selected.sourceType === "social" ? "first website" : "original redesign"} is being built and verified against the brief — it will be delivered right here with its verify score.</p>
                  </section>
                )}

                {selected.status === "rejected" && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                    <h2 className="font-display text-2xl font-semibold">Brief rejected</h2>
                    <p className="mt-1 text-sm text-[var(--dim)]">Rejected {fmtDate(selected.rejected_at)}. No site was built from this brief. Submit again any time for a fresh brief.</p>
                  </section>
                )}

                {selected.status === "ready" && selected.deliveryUrl && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5" aria-label={selected.sourceType === "social" ? "Delivered first website" : "Delivered redesign"}>
                    <h2 className="font-display text-2xl font-semibold">{selected.sourceType === "social" ? "Your first website is ready" : "Your redesign is ready"}</h2>
                    <div className="mt-3 flex items-center gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                        <span className="font-display text-3xl font-bold">{selected.verifyScore ?? "—"}</span>
                      </div>
                      <div>
                        <p className="font-semibold">Verify score / 100</p>
                        <p className="text-sm text-[var(--dim)]">Scored against your approved brief and the Design Engine contract.</p>
                      </div>
                    </div>
                    {selected.verifyNotes && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{selected.verifyNotes}</p>}
                    {selected.finishGate
                      ? <FinishGateRecord gate={selected.finishGate} />
                      : <p className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--dim)]">This site was delivered before the Design Engine finish gate was wired in — no gate record (five-width render, WCAG AA, axe-core) exists for it. New deliveries cannot complete without one.</p>}
                    {selected.seoGate
                      ? <SeoGateRecord gate={selected.seoGate} isSocial={selected.sourceType === "social"} />
                      : <p className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--dim)]">{selected.sourceType === "social"
                          ? "This site was delivered before the SEO gate was wired in — no seo-gaps re-scan, Sniper companion-file, or schema record exists for it, so it was never verified against the 80/100 absolute bar here. New deliveries cannot complete without passing the SEO gate."
                          : "This redesign was delivered before the SEO gate was wired in — no seo-gaps re-scan, Sniper companion-file, or schema record exists for it, so its SEO standing against the original site was never verified here. New deliveries cannot complete without passing the SEO gate."}</p>}
                    {selected.leverGate
                      ? <LeverGateRecord gate={selected.leverGate} baseline={selected.originalLevers} isSocial={selected.sourceType === "social"} />
                      : <p className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--dim)]">This site predates the 6-Lever wiring — no 6-Lever record exists for it, so its conversion standing (total vs the original or the 36/60 bar, TRY and CHOOSE at or above 6) was never verified here. New deliveries cannot complete without passing the 6-Lever gate.</p>}
                    <a href={selected.deliveryUrl} target="_blank" rel="noreferrer" aria-label={selected.sourceType === "social" ? "Open your delivered first website" : "Open your delivered redesign"}
                      className="mt-4 block rounded-[12px] bg-[var(--accent)] px-5 py-3 text-center text-base font-bold text-[var(--on-accent)]">
                      {selected.sourceType === "social" ? "Open your website" : "Open your redesign"}
                    </a>
                    <p className="mt-2 text-center text-xs text-[var(--dim)]">A review page only — nothing has gone live{selected.sourceType === "social" ? " yet. Link it from your Instagram & Facebook bios once you're happy with it." : " on your own site."}</p>
                  </section>
                )}

                <div className="mt-6 border-t border-[var(--border)] pt-4">
                  <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(selected.id)} aria-label="Remove this project"
                    className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-[var(--danger)] disabled:opacity-60">
                    {remove.isPending ? "Removing…" : "Remove this project"}
                  </button>
                </div>
              </article>
            )}
          </>
        )}
      </main>
    </div>
  );
}
