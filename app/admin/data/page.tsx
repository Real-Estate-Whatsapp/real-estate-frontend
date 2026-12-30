"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import api, { apiErrorMessage, isAuthError } from "@/lib/api";
import { clearAdminSession } from "@/lib/auth";
import { formatDateTime, timeAgo } from "@/lib/format";
import { ShimmerBlock } from "@/components/admin/Shimmer";
import ConfirmDialog from "@/components/ConfirmDialog";

/* ------------------------------------------------------------------ */
/*  Types (match the /api/admin/enrichment responses)                 */
/* ------------------------------------------------------------------ */

interface Query {
  _id: string;
  term: string;
  question: string;
  options: { label: string; meaning: string }[];
  examples: { recordId?: string; excerpt: string }[];
  affected: number;
  timesSeen: number;
  status: "open" | "resolved" | "dismissed";
  answer?: { label: string; meaning: string; custom: boolean } | null;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  source: "ai" | "seed";
}

interface Glossary {
  _id: string;
  term: string;
  aliases: string[];
  meaning: string;
  mapsTo?: string | null;
  category: string;
  source: "seed" | "admin";
  active: boolean;
}

interface Run {
  runId: string;
  mode: "dry-run" | "apply";
  trigger: string;
  status: string;
  startedBy?: string | null;
  messagesTotal: number;
  messagesDone: number;
  messagesFailed: number;
  recordsUpdated: number;
  recordsCreated: number;
  fieldsFilled: number;
  fieldsCorrected: number;
  queriesRaised: number;
  inputTokens: number;
  outputTokens: number;
  error?: string | null;
  createdAt: string;
  finishedAt?: string | null;
}

interface Status {
  configured: boolean;
  model: string;
  scheduleEnabled: boolean;
  activeRunId: string | null;
  records: { total: number; withMessage: number; processed: number; pending: number; reprocess: number; failed: number };
  openQueries: number;
  runs: Run[];
}

interface Change {
  _id: string;
  recordId: string;
  kind: "fill" | "correct" | "create";
  field: string;
  before: unknown;
  after: unknown;
  applied: boolean;
  rolledBack: boolean;
}

type Tab = "quality" | "queries" | "glossary" | "runs";

const onAuthError = (err: unknown) => {
  if (isAuthError(err)) {
    clearAdminSession();
    window.location.href = "/admin/login";
    return true;
  }
  return false;
};

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function DataAiPage() {
  const [tab, setTab] = useState<Tab>("quality");
  const [status, setStatus] = useState<Status | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await api.get<Status>("/api/admin/enrichment/status");
      setStatus(res.data);
    } catch (err) {
      onAuthError(err);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get<Status>("/api/admin/enrichment/status")
      .then((res) => alive && setStatus(res.data))
      .catch((err) => onAuthError(err));
    return () => {
      alive = false;
    };
  }, []);

  // Poll while a run is going so progress moves on its own.
  useEffect(() => {
    if (!status?.activeRunId) return;
    const t = setInterval(loadStatus, 5000);
    return () => clearInterval(t);
  }, [status?.activeRunId, loadStatus]);

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "quality", label: "Data quality" },
    { key: "queries", label: "Queries", count: status?.openQueries },
    { key: "glossary", label: "Glossary" },
    { key: "runs", label: "AI runs" },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
      <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-lx-gold">
        <span className="h-px w-8 bg-lx-gold" />
        Data quality
      </p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Data AI</h1>
        <ProgressSummary status={status} />
      </div>
      <p className="mt-2 max-w-2xl text-sm text-lx-fg/60">
        The clean-up reads every WhatsApp message to fill in missing details and fix wrong ones — no AI or key needed.
        Where it isn&apos;t sure, it asks you here; your answer is remembered and applied to every listing that needs it.
      </p>


      <div className="mt-8 flex gap-1 border-b border-lx-fg/10">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === t.key ? "border-[#d4a017] text-lx-fg" : "border-transparent text-lx-fg/55 hover:text-lx-fg"
            }`}
          >
            {t.label}
            {!!t.count && (
              <span className="rounded-full bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-2 py-0.5 text-[11px] font-bold text-black">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "quality" && <QualityTab />}
        {tab === "queries" && <QueriesTab onChange={loadStatus} />}
        {tab === "glossary" && <GlossaryTab />}
        {tab === "runs" && <RunsTab status={status} reload={loadStatus} />}
      </div>
    </main>
  );
}

function ProgressSummary({ status }: { status: Status | null }) {
  if (!status) return <ShimmerBlock className="h-12 w-72 rounded-2xl" />;
  const { total, processed } = status.records;
  const pct = total ? Math.round((processed / total) * 100) : 0;
  return (
    <div className="w-72">
      <div className="flex justify-between text-xs">
        <span className="uppercase tracking-[0.18em] text-lx-fg/55">Records read by AI</span>
        <span className="font-semibold text-lx-gold">
          {processed.toLocaleString("en-IN")} / {total.toLocaleString("en-IN")}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-lx-fg/10">
        <div className="h-full rounded-full bg-gradient-to-r from-[#f5c84c] to-[#d4a017]" style={{ width: `${pct}%` }} />
      </div>
      {status.activeRunId && <p className="mt-1.5 text-xs text-emerald-600">● A run is in progress…</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Queries                                                            */
/* ------------------------------------------------------------------ */

function highlight(text: string, term: string) {
  const parts = term.split(/[\s/]+/).filter((p) => p.length > 1);
  if (!parts.length) return text;
  const re = new RegExp(`(${parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return text.split(re).map((chunk, i) =>
    re.test(chunk) && i % 2 === 1 ? (
      <mark key={i} className="rounded bg-[#f5c84c]/40 px-0.5 text-lx-fg">
        {chunk}
      </mark>
    ) : (
      <span key={i}>{chunk}</span>
    ),
  );
}

function QueriesTab({ onChange }: { onChange: () => void }) {
  const [filter, setFilter] = useState<"open" | "resolved" | "dismissed">("open");
  // Tagged with the filter they belong to, so a tab switch shows the shimmer.
  const [data, setData] = useState<{ filter: string; items: Query[] } | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const items = data?.filter === filter ? data.items : null;

  useEffect(() => {
    let alive = true;
    api
      .get<{ items: Query[]; counts: Record<string, number> }>("/api/admin/enrichment/queries", { params: { status: filter } })
      .then((res) => {
        if (!alive) return;
        setData({ filter, items: res.data.items });
        setCounts(res.data.counts);
      })
      .catch((err) => {
        if (alive && !onAuthError(err)) setError(apiErrorMessage(err, "Could not load queries"));
      });
    return () => {
      alive = false;
    };
  }, [filter]);

  const done = (id: string) => {
    setData((d) => (d ? { ...d, items: d.items.filter((q) => q._id !== id) } : d));
    setCounts((c) => ({ ...c, open: Math.max(0, (c.open ?? 1) - 1) }));
    onChange();
  };

  return (
    <div>
      <div className="flex gap-1 rounded-xl bg-lx-fg/[0.04] p-1 text-sm sm:w-max">
        {(["open", "resolved", "dismissed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 capitalize transition ${
              filter === f ? "bg-lx-card font-medium shadow-sm" : "text-lx-fg/55 hover:text-lx-fg"
            }`}
          >
            {f} {counts[f] ? <span className="text-lx-fg/45">({counts[f]})</span> : null}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      <div className="mt-5 space-y-4">
        {items === null ? (
          [0, 1, 2].map((i) => <ShimmerBlock key={i} className="h-44 w-full rounded-3xl" />)
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-lx-fg/15 px-6 py-16 text-center">
            <p className="font-display text-2xl">{filter === "open" ? "All caught up" : "Nothing here"}</p>
            <p className="mt-1 text-sm text-lx-fg/55">
              {filter === "open"
                ? "New questions appear here whenever Claude finds shorthand it can't read for sure."
                : "Answered and dismissed questions are listed here."}
            </p>
          </div>
        ) : (
          items.map((q) => (filter === "open" ? <QueryCard key={q._id} q={q} onDone={done} /> : <PastQuery key={q._id} q={q} />))
        )}
      </div>
    </div>
  );
}

function QueryCard({ q, onDone }: { q: Query; onDone: (id: string) => void }) {
  const [choice, setChoice] = useState<number | "custom" | null>(null);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await api.post(`/api/admin/enrichment/queries/${q._id}/resolve`, choice === "custom" ? { custom } : { optionIndex: choice });
      onDone(q._id);
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not save the answer"));
      setBusy(false);
    }
  };

  const dismiss = async () => {
    setBusy(true);
    try {
      await api.post(`/api/admin/enrichment/queries/${q._id}/dismiss`);
      onDone(q._id);
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not dismiss"));
      setBusy(false);
    }
  };

  const canSave = choice !== null && (choice !== "custom" || custom.trim().length > 2);

  return (
    <article className="fade-up overflow-hidden rounded-3xl border border-lx-fg/[0.08] bg-[linear-gradient(160deg,var(--lx-card-a)_0%,var(--lx-card-b)_100%)]">
      <div className="p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#d4a017]/50 bg-[#f5c84c]/10 px-3 py-1 font-mono text-sm font-semibold text-lx-gold">
            {q.term}
          </span>
          {q.affected > 0 && (
            <span className="text-xs text-lx-fg/55">
              affects {q.affected} listing{q.affected > 1 ? "s" : ""}
            </span>
          )}
          {q.timesSeen > 1 && <span className="text-xs text-lx-fg/55">· seen {q.timesSeen}×</span>}
          {q.source === "seed" && <span className="text-xs text-lx-fg/55">· setup question</span>}
        </div>
        <h3 className="mt-3 font-display text-xl font-semibold leading-snug">{q.question}</h3>

        {q.examples.length > 0 && (
          <div className="mt-4 space-y-2">
            {q.examples.slice(0, 3).map((ex, i) => (
              <p key={i} className="rounded-xl bg-emerald-500/[0.08] px-4 py-2.5 text-sm leading-relaxed text-lx-fg/80">
                &ldquo;…{highlight(ex.excerpt, q.term)}…&rdquo;
              </p>
            ))}
          </div>
        )}

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {q.options.map((o, i) => (
            <button
              key={i}
              onClick={() => setChoice(i)}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                choice === i
                  ? "border-[#d4a017] bg-[#f5c84c]/10 shadow-[0_0_0_3px_rgba(245,200,76,0.15)]"
                  : "border-lx-fg/12 hover:border-[#d4a017]/50"
              }`}
            >
              <p className="flex items-center gap-2 text-sm font-semibold">
                <span
                  className={`grid h-4 w-4 place-items-center rounded-full border ${
                    choice === i ? "border-[#d4a017] bg-[#d4a017]" : "border-lx-fg/30"
                  }`}
                >
                  {choice === i && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
                {o.label}
              </p>
              <p className="mt-1 pl-6 text-xs leading-relaxed text-lx-fg/60">{o.meaning}</p>
            </button>
          ))}
          <button
            onClick={() => setChoice("custom")}
            className={`rounded-2xl border px-4 py-3 text-left transition sm:col-span-2 ${
              choice === "custom" ? "border-[#d4a017] bg-[#f5c84c]/10" : "border-dashed border-lx-fg/20 hover:border-[#d4a017]/50"
            }`}
          >
            <p className="text-sm font-semibold">Other — I&apos;ll explain</p>
            {choice === "custom" && (
              <textarea
                autoFocus
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder='e.g. "SR here means a store room, not servant room"'
                className="mt-2 min-h-20 w-full resize-y rounded-xl border border-lx-fg/15 bg-lx-card px-3 py-2 text-sm text-lx-fg outline-none focus:border-[#d4a017]"
              />
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-lx-fg/[0.07] bg-lx-fg/[0.02] px-6 py-3">
        <p className="text-xs text-lx-fg/55">
          {error ? <span className="text-red-500">{error}</span> : "Saved to the glossary and applied to every affected listing."}
        </p>
        <div className="flex gap-2">
          <button
            onClick={dismiss}
            disabled={busy}
            className="rounded-xl px-4 py-2 text-sm text-lx-fg/60 ring-1 ring-lx-fg/15 transition hover:text-lx-fg disabled:opacity-50"
          >
            Not important
          </button>
          <button
            onClick={submit}
            disabled={!canSave || busy}
            className="rounded-xl bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-5 py-2 text-sm font-semibold text-black shadow-[0_8px_20px_-8px_rgba(245,200,76,0.7)] transition hover:brightness-110 disabled:opacity-40 disabled:shadow-none"
          >
            {busy ? "Saving…" : "Save answer"}
          </button>
        </div>
      </div>
    </article>
  );
}

function PastQuery({ q }: { q: Query }) {
  return (
    <div className="rounded-2xl border border-lx-fg/[0.08] bg-lx-card px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm">
          <span className="font-mono font-semibold text-lx-gold">{q.term}</span>
          <span className="text-lx-fg/55"> — {q.question}</span>
        </p>
        <span className="text-xs text-lx-fg/50">
          {q.resolvedBy ? `${q.resolvedBy} · ` : ""}
          {q.resolvedAt ? timeAgo(q.resolvedAt) : ""}
        </span>
      </div>
      {q.answer && (
        <p className="mt-2 text-sm">
          <span className="font-semibold text-emerald-600">✓ {q.answer.label}:</span>{" "}
          <span className="text-lx-fg/70">{q.answer.meaning}</span>
        </p>
      )}
      {q.status === "dismissed" && <p className="mt-2 text-sm text-lx-fg/55">Dismissed</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Glossary                                                           */
/* ------------------------------------------------------------------ */

function GlossaryTab() {
  const [rows, setRows] = useState<Glossary[] | null>(null);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ term: "", aliases: "", meaning: "", mapsTo: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get<Glossary[]>("/api/admin/enrichment/glossary");
      setRows(res.data);
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not load the glossary"));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!rows) return null;
    if (!s) return rows;
    return rows.filter((r) => [r.term, r.meaning, ...r.aliases].some((v) => v.toLowerCase().includes(s)));
  }, [rows, q]);

  const save = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/api/admin/enrichment/glossary", {
        term: form.term,
        meaning: form.meaning,
        mapsTo: form.mapsTo,
        aliases: form.aliases.split(",").map((a) => a.trim()).filter(Boolean),
      });
      setForm({ term: "", aliases: "", meaning: "", mapsTo: "" });
      await load();
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (g: Glossary) => {
    try {
      await api.patch(`/api/admin/enrichment/glossary/${g._id}`, { active: !g.active });
      setRows((list) => list?.map((r) => (r._id === g._id ? { ...r, active: !g.active } : r)) ?? null);
    } catch (err) {
      onAuthError(err);
    }
  };

  const field =
    "w-full rounded-xl border border-lx-fg/12 bg-lx-card px-3 py-2.5 text-sm text-lx-fg outline-none transition focus:border-[#d4a017] focus:ring-4 focus:ring-[#f5c84c]/15";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms or meanings…" className={field} />
        <div className="mt-4 overflow-hidden rounded-2xl border border-lx-fg/[0.08]">
          {filtered === null ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <ShimmerBlock key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            filtered.map((g) => (
              <div
                key={g._id}
                className={`flex gap-4 border-b border-lx-fg/[0.06] bg-lx-card px-4 py-3 last:border-0 ${g.active ? "" : "opacity-50"}`}
              >
                <div className="w-36 shrink-0">
                  <p className="font-mono text-sm font-semibold text-lx-gold">{g.term}</p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-wider text-lx-fg/45">
                    {g.category} · {g.source === "admin" ? "your team" : "built-in"}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-lx-fg/85">{g.meaning}</p>
                  {g.aliases.length > 0 && <p className="mt-1 text-xs text-lx-fg/50">also: {g.aliases.join(", ")}</p>}
                  {g.mapsTo && <p className="mt-0.5 font-mono text-[11px] text-lx-fg/45">→ {g.mapsTo}</p>}
                </div>
                <button onClick={() => toggle(g)} className="shrink-0 self-start text-xs text-lx-fg/55 hover:text-lx-fg">
                  {g.active ? "Turn off" : "Turn on"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <form onSubmit={save} className="h-max space-y-3 rounded-3xl border border-lx-fg/[0.08] bg-lx-card p-5 lg:sticky lg:top-24">
        <h3 className="font-display text-xl font-semibold">Teach a term</h3>
        <p className="text-xs text-lx-fg/55">Adding or editing a term applies from the next AI run.</p>
        <input required value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} placeholder='Term, e.g. "sr"' className={field} />
        <input value={form.aliases} onChange={(e) => setForm({ ...form, aliases: e.target.value })} placeholder="Other spellings, comma separated" className={field} />
        <textarea required value={form.meaning} onChange={(e) => setForm({ ...form, meaning: e.target.value })} placeholder="What it means and how to store it" className={`${field} min-h-24 resize-y`} />
        <input value={form.mapsTo} onChange={(e) => setForm({ ...form, mapsTo: e.target.value })} placeholder="Field (optional), e.g. configuration.servantRoom = true" className={field} />
        {error && <p className="text-xs text-red-500">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-gradient-to-r from-[#f5c84c] to-[#d4a017] py-2.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save term"}
        </button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Runs                                                               */
/* ------------------------------------------------------------------ */

function RunsTab({ status, reload }: { status: Status | null; reload: () => void }) {
  const [limit, setLimit] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"apply" | "rules" | { rollback: string } | null>(null);
  const [openRun, setOpenRun] = useState<string | null>(null);

  const start = async (mode: "dry-run" | "apply") => {
    setError("");
    setBusy(true);
    try {
      await api.post("/api/admin/enrichment/runs", { mode, limit });
      reload();
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not start the run"));
    } finally {
      setBusy(false);
    }
  };

  const stop = async (runId: string) => {
    try {
      await api.post(`/api/admin/enrichment/runs/${runId}/stop`);
      reload();
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not stop"));
    }
  };

  const rollback = async (runId: string) => {
    setError("");
    try {
      await api.post(`/api/admin/enrichment/runs/${runId}/rollback`);
      reload();
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not undo the run"));
    }
  };

  const [rulesBusy, setRulesBusy] = useState<"dry-run" | "apply" | null>(null);
  const [rulesResult, setRulesResult] = useState<Run | null>(null);
  const runRules = async (mode: "dry-run" | "apply") => {
    setError("");
    setRulesBusy(mode);
    try {
      const res = await api.post<Run>("/api/admin/enrichment/rules", { mode }, { timeout: 10 * 60 * 1000 });
      setRulesResult(res.data);
      reload();
    } catch (err) {
      if (!onAuthError(err)) setError(apiErrorMessage(err, "Could not run the clean-up"));
    } finally {
      setRulesBusy(null);
    }
  };

  if (!status) return <ShimmerBlock className="h-64 w-full rounded-3xl" />;
  const r = status.records;
  const canRun = status.configured && !status.activeRunId && !busy;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { k: "Waiting to be read", v: r.pending },
          { k: "Re-read after an answer", v: r.reprocess },
          { k: "Read by AI", v: r.processed },
          { k: "Failed", v: r.failed },
        ].map((s) => (
          <div key={s.k} className="rounded-2xl border border-lx-fg/[0.08] bg-lx-card px-4 py-3">
            <p className="text-xs text-lx-fg/55">{s.k}</p>
            <p className="mt-0.5 font-display text-2xl font-semibold">{s.v.toLocaleString("en-IN")}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-[#d4a017]/40 bg-[linear-gradient(160deg,var(--lx-card-a)_0%,var(--lx-card-b)_100%)] p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-semibold">Clean up (no AI)</p>
            <p className="mt-0.5 text-xs text-lx-fg/60">
              Rules read every record and its message: localities and society names in Proptally&apos;s format, city and
              state, BHK, area, price, block, facing, duplicates… Only records not yet checked by the current rules are
              changed. Also runs automatically 4× a day.
            </p>
          </div>
          <button
            onClick={() => runRules("dry-run")}
            disabled={!!rulesBusy || !!status.activeRunId}
            className="rounded-xl px-4 py-2.5 text-sm font-medium ring-1 ring-lx-fg/20 transition hover:ring-[#d4a017] disabled:opacity-40"
          >
            {rulesBusy === "dry-run" ? "Checking…" : "Preview"}
          </button>
          <button
            onClick={() => setConfirm("rules")}
            disabled={!!rulesBusy || !!status.activeRunId}
            className="rounded-xl bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
          >
            {rulesBusy === "apply" ? "Saving…" : "Run & save"}
          </button>
        </div>
        {rulesResult && (
          <p className="mt-3 text-sm text-emerald-600">
            ✓ {rulesResult.mode === "dry-run" ? "Preview" : "Saved"}: {rulesResult.recordsUpdated} records ·{" "}
            {rulesResult.fieldsFilled} filled · {rulesResult.fieldsCorrected} corrected · {rulesResult.queriesRaised} new questions
          </p>
        )}
      </div>

      <div className="rounded-3xl border border-lx-fg/[0.08] bg-lx-card p-5">
        <p className="mb-3 text-sm font-semibold">
          AI clean-up {status.configured ? "" : <span className="font-normal text-lx-fg/55">— needs a Claude key on the server (optional)</span>}
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block text-xs text-lx-fg/55">Messages in this run</span>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="rounded-xl border border-lx-fg/12 bg-lx-card px-3 py-2 text-sm text-lx-fg outline-none"
            >
              {[5, 20, 50, 200, 500, 2000].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={() => start("dry-run")}
            disabled={!canRun}
            className="rounded-xl px-4 py-2.5 text-sm font-medium ring-1 ring-lx-fg/20 transition hover:ring-[#d4a017] disabled:opacity-40"
          >
            Preview (dry run)
          </button>
          <button
            onClick={() => setConfirm("apply")}
            disabled={!canRun}
            className="rounded-xl bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
          >
            Run &amp; save changes
          </button>
          <p className="text-xs text-lx-fg/55 sm:ml-auto">
            {status.scheduleEnabled ? "Also runs automatically 4× a day (6 am, 12 pm, 6 pm, 12 am)." : "Automatic runs are off."}
            <br />
            Model: <span className="font-mono">{status.model}</span>
          </p>
        </div>
        <p className="mt-3 text-xs text-lx-fg/55">
          A preview shows exactly what would change without saving anything. Every saved change keeps the old value, so a run
          can be undone.
        </p>
        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
      </div>

      <div className="space-y-3">
        {status.runs.length === 0 && <p className="text-sm text-lx-fg/55">No runs yet.</p>}
        {status.runs.map((run) => (
          <div key={run.runId} className="overflow-hidden rounded-2xl border border-lx-fg/[0.08] bg-lx-card">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {run.mode === "dry-run" ? "Preview" : "Saved run"}{(run as Run & { model?: string }).model === "rules" ? " · rules" : ""}{" "}
                  <span className="font-normal text-lx-fg/55">· {run.trigger} · {formatDateTime(run.createdAt)}</span>
                </p>
                <p className="mt-0.5 text-xs text-lx-fg/60">
                  {run.messagesDone}/{run.messagesTotal} messages · {run.fieldsFilled} filled · {run.fieldsCorrected} corrected ·{" "}
                  {run.recordsCreated} new listings · {run.queriesRaised} questions
                  {run.messagesFailed ? ` · ${run.messagesFailed} failed` : ""}
                </p>
                {run.error && <p className="mt-0.5 text-xs text-red-500">{run.error}</p>}
              </div>
              <RunBadge status={run.status} />
              {run.status === "running" && (
                <button onClick={() => stop(run.runId)} className="text-xs text-red-500 hover:underline">
                  Stop
                </button>
              )}
              <button onClick={() => setOpenRun(openRun === run.runId ? null : run.runId)} className="text-xs font-medium text-lx-gold hover:underline">
                {openRun === run.runId ? "Hide changes" : "Review changes"}
              </button>
              {run.mode === "apply" && ["done", "stopped", "failed"].includes(run.status) && (
                <button onClick={() => setConfirm({ rollback: run.runId })} className="text-xs text-lx-fg/60 hover:text-red-500">
                  Undo
                </button>
              )}
            </div>
            {openRun === run.runId && <ChangesList runId={run.runId} />}
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={confirm === "rules"}
        title="Run the clean-up and save?"
        message="Records the current rules haven't checked are cleaned and saved. Every change keeps its old value, so this run can be undone."
        confirmLabel="Run & save"
        onConfirm={() => {
          setConfirm(null);
          runRules("apply");
        }}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "apply"}
        title="Save AI changes?"
        message={`Claude will read up to ${limit} messages and save the filled-in and corrected details. Old values are kept so you can undo this run.`}
        confirmLabel="Run & save"
        onConfirm={() => {
          setConfirm(null);
          start("apply");
        }}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={!!confirm && typeof confirm === "object"}
        title="Undo this run?"
        message="Every value this run changed goes back to what it was, and listings it created are removed."
        confirmLabel="Undo run"
        onConfirm={() => {
          const id = confirm && typeof confirm === "object" ? confirm.rollback : null;
          setConfirm(null);
          if (id) rollback(id);
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

function RunBadge({ status }: { status: string }) {
  const style: Record<string, string> = {
    running: "bg-emerald-500/15 text-emerald-600",
    done: "bg-lx-fg/[0.06] text-lx-fg/70",
    failed: "bg-red-500/15 text-red-500",
    stopped: "bg-amber-500/15 text-amber-600",
    "rolled-back": "bg-lx-fg/[0.06] text-lx-fg/50 line-through",
  };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${style[status] ?? ""}`}>
      {status}
    </span>
  );
}

const show = (v: unknown) => {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};

function ChangesList({ runId }: { runId: string }) {
  const [data, setData] = useState<{ items: Change[]; total: number; page: number; pages: number } | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .get(`/api/admin/enrichment/runs/${runId}/changes`, { params: { page } })
      .then((res) => setData(res.data))
      .catch((err) => onAuthError(err));
  }, [runId, page]);

  if (!data) return <div className="border-t border-lx-fg/[0.06] p-4"><ShimmerBlock className="h-24 w-full" /></div>;
  if (!data.items.length) return <p className="border-t border-lx-fg/[0.06] px-5 py-4 text-sm text-lx-fg/55">No field changes in this run.</p>;

  const kindStyle = { fill: "text-emerald-600", correct: "text-amber-600", create: "text-sky-500" };
  return (
    <div className="border-t border-lx-fg/[0.06]">
      <div className="max-h-[420px] overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-lx-card text-[10px] uppercase tracking-wider text-lx-fg/50">
            <tr>
              <th className="px-5 py-2">Record</th>
              <th className="px-2 py-2">Change</th>
              <th className="px-2 py-2">Field</th>
              <th className="px-2 py-2">Before</th>
              <th className="px-2 py-2">After</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((c) => (
              <tr key={c._id} className={`border-t border-lx-fg/[0.05] ${c.rolledBack ? "opacity-40" : ""}`}>
                <td className="px-5 py-2 font-mono text-[11px] text-lx-fg/55">{c.recordId.slice(-6)}</td>
                <td className={`px-2 py-2 font-semibold capitalize ${kindStyle[c.kind]}`}>{c.kind}</td>
                <td className="px-2 py-2 font-mono">{c.field}</td>
                <td className="max-w-48 truncate px-2 py-2 text-lx-fg/55" title={show(c.before)}>{show(c.before)}</td>
                <td className="max-w-64 truncate px-2 py-2 font-medium" title={show(c.after)}>{show(c.after)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.pages > 1 && (
        <div className="flex items-center justify-end gap-3 border-t border-lx-fg/[0.06] px-5 py-2 text-xs">
          <span className="text-lx-fg/55">
            Page {data.page} of {data.pages} · {data.total} changes
          </span>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-30">← Prev</button>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="disabled:opacity-30">Next →</button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Data quality                                                       */
/* ------------------------------------------------------------------ */

interface QualityKey { field: string; label: string; filled: number; pct: number }
interface Quality {
  requirement: { total: number; keys: QualityKey[] };
  inventory: { total: number; keys: QualityKey[] };
  changesByField: Record<string, { filled: number; corrected: number }>;
  duplicates: number;
  allRecords: number;
  cities: { city: string; state: string | null; records: number }[];
}

function QualityTab() {
  const [q, setQ] = useState<Quality | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get<Quality>("/api/admin/enrichment/quality")
      .then((res) => alive && setQ(res.data))
      .catch((err) => alive && !onAuthError(err) && setError(apiErrorMessage(err, "Could not load data quality")));
    return () => {
      alive = false;
    };
  }, []);

  if (error) return <p className="text-sm text-red-500">{error}</p>;
  if (!q) return <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <ShimmerBlock key={i} className="h-64 rounded-3xl" />)}</div>;

  const changes = Object.entries(q.changesByField)
    .filter(([f]) => !f.startsWith("enrichment.") && f !== "*")
    .sort((a, b) => b[1].filled + b[1].corrected - (a[1].filled + a[1].corrected))
    .slice(0, 14);
  const totalFixes = Object.entries(q.changesByField).filter(([f]) => f !== "*").reduce((s, [, v]) => s + v.filled + v.corrected, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { k: "Live requirements", v: q.requirement.total },
          { k: "Live inventory", v: q.inventory.total },
          { k: "Re-posts hidden", v: q.duplicates },
          { k: "Fields filled & fixed", v: totalFixes },
        ].map((s) => (
          <div key={s.k} className="rounded-2xl border border-lx-fg/[0.08] bg-lx-card px-4 py-3">
            <p className="text-xs text-lx-fg/55">{s.k}</p>
            <p className="mt-0.5 font-display text-2xl font-semibold">{s.v.toLocaleString("en-IN")}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {(["requirement", "inventory"] as const).map((lt) => (
          <div key={lt} className="rounded-3xl border border-lx-fg/[0.08] bg-lx-card p-5">
            <h3 className="font-display text-xl font-semibold capitalize">{lt === "requirement" ? "Requirements" : "Inventory"}</h3>
            <p className="text-xs text-lx-fg/55">How many records have each key filled</p>
            <div className="mt-4 space-y-2.5">
              {q[lt].keys.map((k) => (
                <div key={k.field}>
                  <div className="flex justify-between text-xs">
                    <span className="text-lx-fg/75">{k.label}</span>
                    <span className="tabular-nums text-lx-fg/60">
                      {k.filled.toLocaleString("en-IN")} · <span className="font-semibold text-lx-fg">{k.pct}%</span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-lx-fg/10">
                    <div
                      className={`h-full rounded-full ${k.pct >= 70 ? "bg-emerald-500" : k.pct >= 40 ? "bg-[#d4a017]" : "bg-red-400"}`}
                      style={{ width: `${k.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-lx-fg/[0.08] bg-lx-card p-5">
          <h3 className="font-display text-xl font-semibold">What the clean-up added</h3>
          <p className="text-xs text-lx-fg/55">Saved changes per key (undone runs not counted)</p>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-[10px] uppercase tracking-wider text-lx-fg/50">
              <tr><th className="py-1">Key</th><th className="py-1 text-right">Filled</th><th className="py-1 text-right">Fixed</th></tr>
            </thead>
            <tbody>
              {changes.map(([f, v]) => (
                <tr key={f} className="border-t border-lx-fg/[0.06]">
                  <td className="py-1.5 font-mono text-xs">{f}</td>
                  <td className="py-1.5 text-right tabular-nums text-emerald-600">{v.filled.toLocaleString("en-IN")}</td>
                  <td className="py-1.5 text-right tabular-nums text-lx-gold">{v.corrected.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-3xl border border-lx-fg/[0.08] bg-lx-card p-5">
          <h3 className="font-display text-xl font-semibold">Cities &amp; states</h3>
          <p className="text-xs text-lx-fg/55">Every city in the live listings</p>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-[10px] uppercase tracking-wider text-lx-fg/50">
              <tr><th className="py-1">City</th><th className="py-1">State</th><th className="py-1 text-right">Records</th></tr>
            </thead>
            <tbody>
              {q.cities.map((c) => (
                <tr key={`${c.city}-${c.state}`} className="border-t border-lx-fg/[0.06]">
                  <td className="py-1.5 font-medium">{c.city}</td>
                  <td className="py-1.5 text-lx-fg/65">{c.state ?? "—"}</td>
                  <td className="py-1.5 text-right tabular-nums">{c.records.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
