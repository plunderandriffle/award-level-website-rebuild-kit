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
  "brief-ready": { label: "Brief awaiting your approval", tone: "bg-[var(--accent)] text-[var(--accent-text)]" },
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

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  try { return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); } catch { return ""; }
}

export function App() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [niche, setNiche] = useState("");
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

  const approve = useMutation({
    mutationFn: async (id: number) => await api.approveBrief({ id, note: "" }),
    onSuccess: () => { setNotice("Brief approved — your rebuild is underway. The finished redesign will be delivered here with its verify score."); invalidate(); },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not approve the brief."),
  });
  const reject = useMutation({
    mutationFn: async (id: number) => await api.rejectBrief({ id, reason: "" }),
    onSuccess: () => { setNotice("Brief rejected. No rebuild will be built from it — submit again any time for a fresh brief."); invalidate(); },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not reject the brief."),
  });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.removeRebuild({ id }),
    onSuccess: () => { setSelectedId(null); setNotice("Rebuild removed."); invalidate(); },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Could not remove this rebuild."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!siteUrl.trim()) { setFormError("Enter your website URL."); return; }
    if (!niche.trim()) { setFormError("Enter your niche — e.g. wedding photography, dental clinic, coffee roastery."); return; }
    setFormError("");
    submit.mutate();
  };

  const selected: Detail | null = detail.data?.request ?? null;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-3xl px-4 pb-10 pt-5">
        {selectedId == null ? (
          <>
            <header className="mb-5">
              <h1 className="font-display text-4xl font-semibold leading-tight">Your site, rebuilt to award standard.</h1>
              <p className="mt-2 text-base text-[var(--dim)]">
                Submit your website and niche. You get your own site captured and band-mapped beside 3 shortlisted
                Awwwards references — with a cited design brief to approve before any rebuild starts.
              </p>
            </header>

            {studio.data && (
              <section aria-label="Studio stats" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Rebuilds", value: studio.data.stats.total },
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
              <h2 className="font-display text-2xl font-semibold">Start a rebuild</h2>
              <form onSubmit={onSubmit} className="mt-4 space-y-3">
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
                {formError && <p role="alert" className="text-sm font-medium text-[var(--danger)]">{formError}</p>}
                <button type="submit" disabled={submit.isPending} aria-label="Rebuild my website"
                  className="w-full rounded-[12px] bg-[var(--accent)] px-5 py-3.5 text-base font-bold text-[var(--accent-text)] disabled:opacity-60">
                  {submit.isPending ? "Submitting…" : "Rebuild my website"}
                </button>
              </form>
              <div className="mt-4 space-y-1.5 text-sm text-[var(--dim)]">
                <p><strong className="text-[var(--text)]">Inspiration only.</strong> Your rebuild is an original redesign inspired by the references — never a copy of a winner's design, and no Awwwards screenshots or assets are republished. Awwwards content remains its creators' property.</p>
                <p><strong className="text-[var(--text)]">Nothing goes live.</strong> The delivered redesign is a page you review here. Nothing is published, posted, or sent from this Space — nothing changes on your own site.</p>
                <p><strong className="text-[var(--text)]">Your approval gates the build.</strong> No rebuild starts until you approve the brief.</p>
                <p><strong className="text-[var(--text)]">Design Engine, wired in.</strong> Briefs built since the Design Engine wiring record the contract, trade sheet, and token palette they were built from — earlier briefs show a provenance note instead — and no redesign is delivered until its finish gate (five-width render check, WCAG AA contrast, axe-core) passes in full. The record sits next to the verify score.</p>
              </div>
            </section>

            {notice && <p role="status" className="mb-4 rounded-[12px] bg-[var(--notice)] px-4 py-3 text-sm font-medium">{notice}</p>}

            <section aria-label="Your rebuilds">
              <h2 className="font-display mb-3 text-2xl font-semibold">Your rebuilds</h2>
              {studio.isPending && <p className="text-sm text-[var(--dim)]">Loading…</p>}
              {studio.error && <p className="text-sm text-[var(--danger)]">Could not load your rebuilds. Pull to refresh or reopen the Space.</p>}
              {studio.data && studio.data.requests.length === 0 && (
                <div className="rounded-[16px] border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center">
                  <p className="font-display text-xl font-semibold">No rebuilds yet</p>
                  <p className="mt-1 text-sm text-[var(--dim)]">Submit your site above — your capture, 3 Awwwards references, and your cited brief will appear here.</p>
                </div>
              )}
              <div className="space-y-3">
                {studio.data?.requests.map((r: Summary) => (
                  <button key={r.id} type="button" onClick={() => { setSelectedId(r.id); setNotice(""); }} aria-label={`Open rebuild for ${r.siteUrl}`}
                    className="block w-full rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{r.siteUrl}</p>
                        <p className="text-sm text-[var(--dim)]">{r.niche} · {fmtDate(r.created_at)}</p>
                      </div>
                      <StatusPill status={r.status} />
                    </div>
                    {r.status === "ready" && (
                      <p className="mt-2 text-sm font-semibold text-emerald-800">Verify score: {r.verifyScore ?? "—"} / 100</p>
                    )}
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setSelectedId(null)} aria-label="Back to all rebuilds"
              className="mb-4 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold">← All rebuilds</button>

            {detail.isPending && <p className="text-sm text-[var(--dim)]">Loading…</p>}
            {detail.error && <p className="text-sm text-[var(--danger)]">Could not load this rebuild.</p>}
            {selected && (
              <article>
                <header className="mb-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h1 className="break-all font-display text-3xl font-semibold leading-tight">{selected.siteUrl}</h1>
                      <p className="mt-1 text-sm text-[var(--dim)]">{selected.niche} · Submitted {fmtDate(selected.created_at)}</p>
                    </div>
                    <StatusPill status={selected.status} />
                  </div>
                </header>

                {notice && <p role="status" className="mb-4 rounded-[12px] bg-[var(--notice)] px-4 py-3 text-sm font-medium">{notice}</p>}

                {selected.status === "brief-pending" && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                    <h2 className="font-display text-2xl font-semibold">Your brief is being built</h2>
                    <p className="mt-2 text-sm text-[var(--dim)]">Your site is being captured and band-mapped, and 3 Awwwards winners in your niche are being shortlisted with their full design DNA. When the cited brief lands, it appears here for your approval — nothing rebuilds before that.</p>
                  </section>
                )}

                {selected.status === "failed" && (
                  <section className="mb-4 rounded-[16px] border border-red-200 bg-red-50 p-5">
                    <h2 className="font-display text-2xl font-semibold text-red-900">This one hit a wall</h2>
                    <p className="mt-2 text-sm text-red-900">{selected.failureReason ?? "The work failed without a recorded reason."}</p>
                    <p className="mt-2 text-sm text-red-900">Remove it below and submit again — a fresh brief starts from your real site.</p>
                  </section>
                )}

                {selected.capture && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5" aria-label="Your site capture">
                    <h2 className="font-display text-2xl font-semibold">Your site, captured</h2>
                    {selected.capture.summary && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{selected.capture.summary}</p>}
                    <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-[var(--dim)]">Band map</h3>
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
                    <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-[var(--dim)]">Stack notes</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{selected.capture.stackNotes || "Not recorded."}</p>
                  </section>
                )}

                {selected.references.length > 0 && (
                  <section className="mb-4" aria-label="Shortlisted Awwwards references">
                    <h2 className="font-display mb-3 text-2xl font-semibold">Shortlisted references</h2>
                    <p className="mb-3 text-sm text-[var(--dim)]">Real Awwwards winners in your niche — inspiration for an original redesign, never a template to copy.</p>
                    <div className="space-y-3">
                      {selected.references.map((ref, i) => (
                        <div key={i} className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                          <p className="font-display text-xl font-semibold">{ref.title}</p>
                          {ref.awards && <p className="mt-1 text-sm font-semibold text-[var(--accent)]">{ref.awards}</p>}
                          <div className="mt-3"><Palette colors={ref.palette} /></div>
                          {ref.stack && <><h3 className="mt-3 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Stack</h3><p className="mt-0.5 whitespace-pre-wrap text-sm">{ref.stack}</p></>}
                          {ref.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--dim)]">{ref.notes}</p>}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {ref.url && <a href={ref.url} target="_blank" rel="noreferrer" aria-label={`Visit ${ref.title}`} className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-text)]">Visit site</a>}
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
                    <p className="mt-1 text-sm text-[var(--dim)]">Approving starts the rebuild — an original redesign built to this brief. Rejecting it builds nothing.</p>
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <button type="button" disabled={approve.isPending} onClick={() => approve.mutate(selected.id)} aria-label="Approve brief and start rebuild"
                        className="flex-1 rounded-[12px] bg-[var(--accent)] px-5 py-3 text-base font-bold text-[var(--accent-text)] disabled:opacity-60">
                        {approve.isPending ? "Approving…" : "Approve brief — start my rebuild"}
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
                    <h2 className="font-display text-2xl font-semibold">Rebuild underway</h2>
                    <p className="mt-1 text-sm text-[var(--dim)]">Approved {fmtDate(selected.approved_at)}. Your original redesign is being built and verified against the brief — it will be delivered right here with its verify score.</p>
                  </section>
                )}

                {selected.status === "rejected" && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5">
                    <h2 className="font-display text-2xl font-semibold">Brief rejected</h2>
                    <p className="mt-1 text-sm text-[var(--dim)]">Rejected {fmtDate(selected.rejected_at)}. No rebuild was built from this brief. Submit the site again any time for a fresh brief.</p>
                  </section>
                )}

                {selected.status === "ready" && selected.deliveryUrl && (
                  <section className="mb-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5" aria-label="Delivered redesign">
                    <h2 className="font-display text-2xl font-semibold">Your redesign is ready</h2>
                    <div className="mt-3 flex items-center gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-text)]">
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
                      : <p className="mt-4 rounded-[12px] bg-[var(--surface-alt)] px-4 py-3 text-sm text-[var(--dim)]">This redesign was delivered before the Design Engine finish gate was wired in — no gate record (five-width render, WCAG AA, axe-core) exists for it. New deliveries cannot complete without one.</p>}
                    <a href={selected.deliveryUrl} target="_blank" rel="noreferrer" aria-label="Open your delivered redesign"
                      className="mt-4 block rounded-[12px] bg-[var(--accent)] px-5 py-3 text-center text-base font-bold text-[var(--accent-text)]">
                      Open your redesign
                    </a>
                    <p className="mt-2 text-center text-xs text-[var(--dim)]">A review page only — nothing has gone live on your own site.</p>
                  </section>
                )}

                <div className="mt-6 border-t border-[var(--border)] pt-4">
                  <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(selected.id)} aria-label="Remove this rebuild"
                    className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-[var(--danger)] disabled:opacity-60">
                    {remove.isPending ? "Removing…" : "Remove this rebuild"}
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
