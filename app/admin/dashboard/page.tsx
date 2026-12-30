"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api, { apiErrorMessage, isAuthError } from "@/lib/api";
import { clearAdminSession } from "@/lib/auth";
import { dayLabel, startOfDay } from "@/lib/format";
import RequirementRow from "@/components/admin/RequirementRow";
import { RequirementRowSkeleton, ShimmerBlock } from "@/components/admin/Shimmer";
import type { FeedItem, FeedResponse } from "@/components/admin/types";

type Preset = "all" | "today" | "yesterday" | "7d" | "30d" | "custom";

const PRESETS: { key: Preset; label: string }[] = [
  { key: "all", label: "All time" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "custom", label: "Custom" },
];

const PAGE_SIZE = 20;
const POLL_MS = 30_000;
const FILTER_KEY = "proptally_admin_feed_filters";

/** Turn the selected preset (or custom dates) into an ISO from/to range. */
function rangeFor(preset: Preset, customFrom: string, customTo: string) {
  const now = new Date();
  const today = startOfDay(now);
  const day = 86400000;
  switch (preset) {
    case "today":
      return { from: today.toISOString() };
    case "yesterday":
      return {
        from: new Date(today.getTime() - day).toISOString(),
        to: new Date(today.getTime() - 1).toISOString(),
      };
    case "7d":
      return { from: new Date(today.getTime() - 6 * day).toISOString() };
    case "30d":
      return { from: new Date(today.getTime() - 29 * day).toISOString() };
    case "custom": {
      const r: { from?: string; to?: string } = {};
      if (customFrom) r.from = startOfDay(new Date(customFrom)).toISOString();
      if (customTo) {
        const end = startOfDay(new Date(customTo));
        end.setHours(23, 59, 59, 999);
        r.to = end.toISOString();
      }
      return r;
    }
    default:
      return {};
  }
}

const todayInput = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

interface RequirementStats {
  total: number;
  unique: number;
  reposts: number;
  today: number;
  inventoryTotal: number;
  inv100: number;
  inv90: number;
  inv80: number;
  inv60: number;
  best60: number;
  invMatched: number;
  best100: number;
  best90: number;
  best80: number;
  noMatch: number;
}

export default function DashboardPage() {
  const [preset, setPreset] = useState<Preset>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [filtersLoaded, setFiltersLoaded] = useState(false);

  const [items, setItems] = useState<FeedItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [stats, setStats] = useState<FeedResponse["stats"]>();
  // Totals over ALL requirements in the current range/search, from their own endpoint.
  const [totals, setTotals] = useState<RequirementStats>();
  // The Refresh button asks the backend to recompute the totals now.
  const freshNext = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [newCount, setNewCount] = useState(0);

  const requestId = useRef(0);
  const sentinel = useRef<HTMLDivElement>(null);

  const range = useMemo(
    () => rangeFor(preset, customFrom, customTo),
    // Re-evaluated when the filters change, which is what we want.
    [preset, customFrom, customTo],
  );

  // Restore filters from this browser tab (so "back" from a detail page keeps them).
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(FILTER_KEY) || "null");
      if (saved) {
        setPreset(saved.preset || "all");
        setCustomFrom(saved.customFrom || "");
        setCustomTo(saved.customTo || "");
        setSearch(saved.q || "");
        setQ(saved.q || "");
      }
    } catch {
      /* ignore */
    }
    setFiltersLoaded(true);
  }, []);

  useEffect(() => {
    if (!filtersLoaded) return;
    sessionStorage.setItem(
      FILTER_KEY,
      JSON.stringify({ preset, customFrom, customTo, q }),
    );
  }, [filtersLoaded, preset, customFrom, customTo, q]);

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const handleError = useCallback((err: unknown) => {
    if (isAuthError(err)) {
      clearAdminSession();
      window.location.href = "/admin/login";
      return;
    }
    setError(apiErrorMessage(err, "Could not load requirements"));
  }, []);

  const fetchPage = useCallback(
    async (nextCursor: string | null) => {
      const id = ++requestId.current;
      if (nextCursor) setLoadingMore(true);
      else setInitialLoading(true);
      setError("");

      try {
        const res = await api.get<FeedResponse>("/api/admin/requirements/feed", {
          params: {
            limit: PAGE_SIZE,
            cursor: nextCursor || undefined,
            from: range.from,
            to: range.to,
            q: q || undefined,
          },
        });
        if (id !== requestId.current) return; // a newer request superseded this one
        const data = res.data;
        setItems((prev) => {
          if (!nextCursor) return data.items;
          const seen = new Set(prev.map((p) => p._id));
          return [...prev, ...data.items.filter((i) => !seen.has(i._id))];
        });
        setCursor(data.nextCursor);
        setHasMore(data.hasMore);
        if (data.stats) setStats(data.stats);
        if (!nextCursor) {
          setTotals(undefined);
          api
            .get<RequirementStats>("/api/admin/requirements/stats", {
              params: { from: range.from, to: range.to, q: q || undefined, fresh: freshNext.current ? "1" : undefined },
            })
            .then((r) => id === requestId.current && setTotals(r.data))
            .catch(() => undefined)
            .finally(() => {
              freshNext.current = false;
              setRefreshing(false);
            });
        }
        if (!nextCursor) setNewCount(0);
      } catch (err) {
        if (id !== requestId.current) return;
        handleError(err);
        setHasMore(false);
      } finally {
        if (id === requestId.current) {
          setInitialLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [range.from, range.to, q, handleError],
  );

  // Reload from the top whenever the filters change.
  useEffect(() => {
    if (!filtersLoaded) return;
    setItems([]);
    setCursor(null);
    setHasMore(true);
    window.scrollTo({ top: 0 });
    fetchPage(null);
  }, [filtersLoaded, fetchPage]);

  // Infinite scroll: load the next page when the sentinel comes into view.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          hasMore &&
          !initialLoading &&
          !loadingMore &&
          cursor
        ) {
          fetchPage(cursor);
        }
      },
      { rootMargin: "600px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [cursor, hasMore, initialLoading, loadingMore, fetchPage]);

  // Poll for requirements newer than the top one; show a "new" pill.
  // The feed is ordered by when the message was posted; "new" uses the same clock.
  const newest = items[0]?.poster?.postedAt || items[0]?.createdAt;
  const rangeIsOpen = !range.to;
  useEffect(() => {
    if (!newest || !rangeIsOpen) return;
    const tick = async () => {
      try {
        const res = await api.get<{ count: number }>(
          "/api/admin/requirements/feed/new-count",
          { params: { since: newest, q: q || undefined } },
        );
        setNewCount(res.data.count || 0);
      } catch {
        /* silent — the next tick will retry */
      }
    };
    const t = setInterval(tick, POLL_MS);
    return () => clearInterval(t);
  }, [newest, rangeIsOpen, q]);

  const refresh = () => {
    freshNext.current = true;
    setRefreshing(true);
    setNewCount(0);
    fetchPage(null);
  };

  const showNew = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    fetchPage(null);
  };

  // Group the feed by day for the date headers.
  const groups = useMemo(() => {
    const out: { label: string; items: FeedItem[] }[] = [];
    for (const it of items) {
      const label = dayLabel(it.poster?.postedAt || it.createdAt);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(it);
      else out.push({ label, items: [it] });
    }
    return out;
  }, [items]);

  const filtersActive = preset !== "all" || !!q;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
      {/* Heading */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-lx-gold"><span className="h-px w-8 bg-lx-gold" />Admin console</p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">Requirements</h1>
        </div>

        <p className="text-sm text-lx-fg/60">
          Today:{" "}
          <span className="font-semibold tabular-nums text-lx-fg">{(totals?.today ?? stats?.today ?? 0).toLocaleString("en-IN")}</span>{" "}
          new requirements{preset !== "all" && <span className="text-lx-fg/45"> · totals below are for the selected range</span>}
        </p>
      </div>

      {/* Totals as a tree: all data, from GET /api/admin/requirements/stats */}
      <StatsTree t={totals} />

      {/* Filter bar */}
      <div className="sticky top-16 z-20 -mx-4 mt-8 border-b border-lx-fg/5 bg-lx-bg/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex gap-1 overflow-x-auto rounded-xl bg-lx-fg/[0.04] p-1 [scrollbar-width:none]">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                onClick={() => {
                  setPreset(p.key);
                  if (p.key === "custom" && !customFrom && !customTo) {
                    setCustomTo(todayInput());
                  }
                }}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-sm transition ${
                  preset === p.key
                    ? "bg-lx-card font-medium text-lx-fg shadow-sm"
                    : "text-lx-fg/55 hover:text-lx-fg"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === "custom" && (
            <div className="flex items-center gap-2 text-sm">
              <input
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-lg border border-lx-fg/10 bg-lx-card px-2.5 py-1.5 outline-none focus:border-lx-fg/30"
              />
              <span className="text-lx-fg/55">to</span>
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-lg border border-lx-fg/10 bg-lx-card px-2.5 py-1.5 outline-none focus:border-lx-fg/30"
              />
            </div>
          )}

          <div className="relative lg:ml-auto lg:w-80">
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-lx-fg/50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, locality, project…"
              className="w-full rounded-xl border border-lx-fg/10 bg-lx-card py-2 pl-9 pr-8 text-sm outline-none transition placeholder:text-lx-fg/50 focus:border-lx-fg/30 focus:ring-4 focus:ring-lx-fg/5"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-lx-fg/55 hover:bg-lx-fg/5 hover:text-lx-fg"
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>
          <button
            onClick={refresh}
            disabled={refreshing}
            title="Load the latest requirements, matches and totals"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-lx-fg/10 bg-lx-card px-3.5 py-2 text-sm font-medium transition hover:border-[#d4a017]/60 hover:text-lx-gold disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a9 9 0 1 1-3-6.7" />
              <path d="M21 3v6h-6" />
            </svg>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* New requirements pill */}
      {newCount > 0 && (
        <div className="pointer-events-none sticky top-[8.5rem] z-20 flex justify-center">
          <button
            onClick={showNew}
            className="fade-up pointer-events-auto mt-3 flex items-center gap-2 rounded-full bg-lx-fg px-4 py-2 text-sm font-medium text-lx-bg shadow-lg shadow-black/20 transition hover:bg-lx-fg"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {newCount} new requirement{newCount > 1 ? "s" : ""}
            <span aria-hidden>↑</span>
          </button>
        </div>
      )}

      {error && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          <span>{error}</span>
          <button
            onClick={() => fetchPage(items.length ? cursor : null)}
            className="shrink-0 font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Feed */}
      <div className="mt-6">
        {initialLoading && items.length === 0 ? (
          <div className="space-y-3">
            <ShimmerBlock className="mb-4 h-4 w-24" />
            {Array.from({ length: 6 }).map((_, i) => (
              <RequirementRowSkeleton key={i} />
            ))}
          </div>
        ) : items.length === 0 && !error ? (
          <EmptyState filtered={filtersActive} />
        ) : (
          <div className="space-y-8">
            {groups.map((g) => (
              <section key={g.label}>
                <div className="mb-3 flex items-center gap-3">
                  <h2 className="text-sm font-semibold text-lx-fg/70">{g.label}</h2>
                  <span className="rounded-full bg-lx-fg/[0.05] px-2 py-0.5 text-xs font-medium tabular-nums text-lx-fg/50">
                    {g.items.length}
                    {hasMore && g === groups[groups.length - 1] ? "+" : ""}
                  </span>
                  <span className="h-px flex-1 bg-lx-fg/[0.06]" />
                </div>
                <div className="space-y-2.5">
                  {g.items.map((it) => (
                    <RequirementRow key={it._id} item={it} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {loadingMore && (
          <div className="mt-2.5 space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <RequirementRowSkeleton key={i} />
            ))}
          </div>
        )}

        <div ref={sentinel} className="h-px" />

        {!hasMore && items.length > 0 && (
          <p className="mt-10 text-center text-sm text-lx-fg/50">
            That&apos;s everything · {items.length} requirement{items.length > 1 ? "s" : ""}
          </p>
        )}
      </div>
    </main>
  );
}


function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-lx-fg/10 bg-lx-card/50 px-6 py-16 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-lx-fg/[0.04] text-lx-fg/55">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 7h18M3 12h18M3 17h10" />
        </svg>
      </div>
      <p className="mt-4 font-medium">
        {filtered ? "No requirements match these filters" : "No requirements yet"}
      </p>
      <p className="mt-1 text-sm text-lx-fg/58">
        {filtered
          ? "Try a wider date range or clear the search."
          : "New requirements will show up here as they come in."}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Totals tree                                                        */
/* ------------------------------------------------------------------ */

const TONES = {
  green: { dot: "bg-emerald-500", text: "text-emerald-600", bar: "bg-emerald-500" },
  blue: { dot: "bg-sky-500", text: "text-sky-600", bar: "bg-sky-500" },
  amber: { dot: "bg-amber-500", text: "text-amber-600", bar: "bg-amber-500" },
  violet: { dot: "bg-violet-500", text: "text-violet-600", bar: "bg-violet-500" },
  red: { dot: "bg-rose-500", text: "text-rose-600", bar: "bg-rose-400" },
  grey: { dot: "bg-lx-fg/30", text: "text-lx-fg/60", bar: "bg-lx-fg/15" },
} as const;
type Tone = keyof typeof TONES;

const fmt = (n?: number) => (n ?? 0).toLocaleString("en-IN");
const pct = (n: number, of: number) => (of > 0 ? Math.round((n / of) * 100) : 0);

/** One row of the tree: └─ ● label ........ value (x%) */
function Leaf({ label, value, of, tone, last, note }: { label: string; value: number; of: number; tone: Tone; last?: boolean; note?: string }) {
  return (
    <li className="relative flex items-center gap-3 py-1.5 pl-6">
      {/* tree connector */}
      <span className={`absolute left-2 top-0 w-px bg-lx-fg/15 ${last ? "h-1/2" : "h-full"}`} />
      <span className="absolute left-2 top-1/2 h-px w-3 bg-lx-fg/15" />
      <span className={`h-2 w-2 shrink-0 rounded-full ${TONES[tone].dot}`} />
      <span className="min-w-0 flex-1 truncate text-sm text-lx-fg/75">
        {label}
        {note && <span className="ml-1.5 text-xs text-lx-fg/45">{note}</span>}
      </span>
      <span className="w-10 text-right text-xs tabular-nums text-lx-fg/45">{pct(value, of)}%</span>
      <span className={`w-16 text-right text-base font-semibold tabular-nums ${TONES[tone].text}`}>{fmt(value)}</span>
    </li>
  );
}

function SplitBar({ parts, of }: { parts: { value: number; tone: Tone }[]; of: number }) {
  return (
    <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-lx-fg/[0.06]">
      {parts.map((p, i) => (
        <span key={i} className={TONES[p.tone].bar} style={{ width: `${pct(p.value, of)}%` }} />
      ))}
    </div>
  );
}

function StatsTree({ t }: { t?: RequirementStats }) {
  if (!t) {
    return (
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ShimmerBlock className="h-64 rounded-3xl" />
        <ShimmerBlock className="h-64 rounded-3xl" />
      </div>
    );
  }
  const notMatching = Math.max(0, t.inventoryTotal - t.invMatched);
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {/* Requirements branch */}
      <section className="rounded-3xl border border-lx-fg/[0.07] bg-lx-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-semibold">Requirements</h2>
          <span className="font-display text-3xl font-semibold tabular-nums">{fmt(t.total)}</span>
        </div>
        <p className="text-xs text-lx-fg/50">Every requirement in the database</p>

        <ul className="mt-3">
          <li className="relative py-1.5 pl-6">
            <span className="absolute left-2 top-0 h-full w-px bg-lx-fg/15" />
            <span className="absolute left-2 top-[1.15rem] h-px w-3 bg-lx-fg/15" />
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Unique <span className="font-normal text-lx-fg/50">(shown in the list)</span></span>
              <span className="text-base font-semibold tabular-nums">{fmt(t.unique)}</span>
            </div>
            <p className="text-[11px] text-lx-fg/45">Each counted once, by its best inventory match</p>
            <ul className="mt-1">
              <Leaf label="100% match" value={t.best100} of={t.unique} tone="green" />
              <Leaf label="90–99% match" value={t.best90} of={t.unique} tone="blue" />
              <Leaf label="80–89% match" value={t.best80} of={t.unique} tone="amber" />
              <Leaf label="60–79% close match" value={t.best60} of={t.unique} tone="violet" />
              <Leaf label="No match" note="below 60%" value={t.noMatch} of={t.unique} tone="red" last />
            </ul>
            <SplitBar
              of={t.unique}
              parts={[
                { value: t.best100, tone: "green" },
                { value: t.best90, tone: "blue" },
                { value: t.best80, tone: "amber" },
                { value: t.best60, tone: "violet" },
                { value: t.noMatch, tone: "red" },
              ]}
            />
          </li>
          <Leaf label="Re-posts" note="same message posted again, hidden" value={t.reposts} of={t.total} tone="grey" last />
        </ul>
      </section>

      {/* Inventory branch */}
      <section className="rounded-3xl border border-lx-fg/[0.07] bg-lx-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-semibold">Inventory</h2>
          <span className="font-display text-3xl font-semibold tabular-nums">{fmt(t.inventoryTotal)}</span>
        </div>
        <p className="text-xs text-lx-fg/50">Live listings (re-posts hidden)</p>

        <ul className="mt-3">
          <li className="relative py-1.5 pl-6">
            <span className="absolute left-2 top-0 h-full w-px bg-lx-fg/15" />
            <span className="absolute left-2 top-[1.15rem] h-px w-3 bg-lx-fg/15" />
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Match a requirement <span className="font-normal text-lx-fg/50">(60%+)</span></span>
              <span className="text-base font-semibold tabular-nums">{fmt(t.invMatched)}</span>
            </div>
            <p className="text-[11px] text-lx-fg/45">Each listing counted once, at its best % against any requirement</p>
            <ul className="mt-1">
              <Leaf label="100% match" value={t.inv100} of={t.invMatched} tone="green" />
              <Leaf label="90–99% match" value={t.inv90} of={t.invMatched} tone="blue" />
              <Leaf label="80–89% match" value={t.inv80} of={t.invMatched} tone="amber" />
              <Leaf label="60–79% close match" value={t.inv60} of={t.invMatched} tone="violet" last />
            </ul>
            <SplitBar
              of={t.invMatched}
              parts={[
                { value: t.inv100, tone: "green" },
                { value: t.inv90, tone: "blue" },
                { value: t.inv80, tone: "amber" },
                { value: t.inv60, tone: "violet" },
              ]}
            />
          </li>
          <Leaf label="Not matching any requirement" value={notMatching} of={t.inventoryTotal} tone="grey" last />
        </ul>
      </section>
    </div>
  );
}
