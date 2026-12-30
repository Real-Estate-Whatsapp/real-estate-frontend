"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import api, { apiErrorMessage, isAuthError } from "@/lib/api";
import { clearAdminSession } from "@/lib/auth";
import {
  formatArea,
  formatBudget,
  formatDateTime,
  formatPhone,
  humanize,
  timeAgo,
  TRANSACTION_LABEL,
} from "@/lib/format";
import ContactActions from "@/components/admin/ContactActions";
import InventoryCard, { ListingDetails, RawMessage } from "@/components/admin/InventoryCard";
import { BUCKETS } from "@/components/admin/MatchBadges";
import { allLocalities, listingPlace, listingTitle, LocalityChips } from "@/components/admin/RequirementRow";
import { InventoryCardSkeleton, ShimmerBlock } from "@/components/admin/Shimmer";
import type { BucketKey, RequirementDetail } from "@/components/admin/types";

export default function RequirementDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  // Results are tagged with the id they belong to, so moving to another
  // requirement shows the skeleton instead of the previous one's data.
  const [result, setResult] = useState<{ id: string; data?: RequirementDetail; error?: string } | null>(null);
  const data = result?.id === id ? result.data ?? null : null;
  const error = result?.id === id ? result.error ?? "" : "";
  const [tab, setTab] = useState<BucketKey>("exact");
  const [showReqDetails, setShowReqDetails] = useState(false);
  // Refresh button: bump to load the requirement and its matches again.
  const [reloadKey, setReloadKey] = useState(0);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    api
      .get<RequirementDetail>(`/api/admin/requirements/${id}/detail`)
      .then((res) => {
        if (!alive) return;
        setResult({ id, data: res.data });
        // Open the best non-empty bucket (keep the open tab on a refresh if it still has matches).
        const first = BUCKETS.find((b) => (res.data.recommendations[b.key] ?? []).length > 0);
        setTab((t) => (reloadKey > 0 && (res.data.recommendations[t] ?? []).length > 0 ? t : first?.key || "exact"));
      })
      .catch((err) => {
        if (!alive) return;
        if (isAuthError(err)) {
          clearAdminSession();
          window.location.href = "/admin/login";
          return;
        }
        setResult({ id, error: apiErrorMessage(err, "Could not load this requirement") });
      })
      .finally(() => alive && setReloading(false));
    return () => {
      alive = false;
    };
    // reloadKey: the Refresh button
  }, [id, reloadKey]);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6">
      <Link
        href="/admin/dashboard"
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 -ml-2 text-sm text-lx-fg/55 transition hover:bg-lx-fg/5 hover:text-lx-fg"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
        All requirements
      </Link>
      <button
        onClick={() => {
          setReloading(true);
          setReloadKey((k) => k + 1);
        }}
        disabled={reloading}
        title="Load this requirement and its matches again"
        className="float-right inline-flex items-center gap-2 rounded-xl border border-lx-fg/10 bg-lx-card px-3 py-1.5 text-sm font-medium transition hover:border-[#d4a017]/60 hover:text-lx-gold disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className={`h-4 w-4 ${reloading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-3-6.7" />
          <path d="M21 3v6h-6" />
        </svg>
        {reloading ? "Refreshing…" : "Refresh"}
      </button>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-500">
          {error}
        </div>
      ) : !data ? (
        <DetailSkeleton />
      ) : (
        <>
          <RequirementHeader
            data={data}
            open={showReqDetails}
            onToggle={() => setShowReqDetails((v) => !v)}
          />

          {/* Recommendation tabs */}
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">Recommended inventory</h2>
              <p className="mt-0.5 text-sm text-lx-fg/58">
                Scored against {data.totalCandidates} candidate
                {data.totalCandidates === 1 ? "" : "s"} in the same segment, type and locality.
              </p>
            </div>
          </div>

          <div className="sticky top-16 z-20 -mx-4 mt-4 bg-lx-bg/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BUCKETS.map((b) => {
                const n = (data.recommendations[b.key] ?? []).length;
                const active = tab === b.key;
                return (
                  <button
                    key={b.key}
                    onClick={() => setTab(b.key)}
                    className={`flex items-center justify-between gap-2 rounded-xl px-4 py-3 text-left transition ${
                      active
                        ? `bg-lx-card shadow-sm ring-1 ${b.ring}`
                        : "bg-lx-fg/[0.03] hover:bg-lx-fg/[0.05]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${b.dot}`} />
                      <span className={`text-sm font-medium ${active ? b.text : "text-lx-fg/60"}`}>
                        {b.label}
                      </span>
                    </span>
                    <span
                      className={`text-lg font-semibold tabular-nums ${
                        active ? b.text : n ? "text-lx-fg/70" : "text-lx-fg/40"
                      }`}
                    >
                      {n}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {data.recommendations[tab].length === 0 ? (
              <div className="rounded-2xl border border-dashed border-lx-fg/10 bg-lx-card/50 px-6 py-14 text-center">
                <p className="font-medium">
                  No inventory at {BUCKETS.find((b) => b.key === tab)?.label.toLowerCase()}
                </p>
                <p className="mt-1 text-sm text-lx-fg/58">
                  {BUCKETS.some((b) => (data.recommendations[b.key] ?? []).length > 0)
                    ? "Check the other tabs."
                    : "Nothing scored 60% or above for this requirement yet."}
                </p>
              </div>
            ) : (
              data.recommendations[tab].map((inv) => <InventoryCard key={inv._id} inv={inv} wanted={allLocalities(data.requirement)} />)
            )}
          </div>
        </>
      )}
    </main>
  );
}

function RequirementHeader({
  data,
  open,
  onToggle,
}: {
  data: RequirementDetail;
  open: boolean;
  onToggle: () => void;
}) {
  const r = data.requirement;
  const { poster } = r;
  const tx = r.transactionType ? TRANSACTION_LABEL[r.transactionType] : null;
  const posted = poster.postedAt || r.createdAt;

  const facts = [
    { label: "Budget", value: formatBudget(r.requirement?.premiumBudget) },
    {
      label: "Area",
      value:
        formatArea(r.area?.superBuiltup, r.area?.unit) ||
        formatArea(r.area?.carpet, r.area?.unit) ||
        formatArea(r.area?.plot, r.area?.unit),
    },
    { label: "Furnishing", value: r.building?.furnishing ? humanize(r.building.furnishing) : null },
    { label: "Segment", value: r.segment ? humanize(r.segment) : null },
  ];

  return (
    <section className="mt-4 overflow-hidden rounded-3xl bg-[#0f0f13] text-white shadow-xl shadow-black/10">
      <div className="relative p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#f5c84c]/15 blur-3xl" />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md bg-white/10 px-2 py-1 font-semibold uppercase tracking-wider text-white/80">
              Requirement
            </span>
            {tx && (
              <span className="rounded-md bg-white px-2 py-1 font-semibold uppercase tracking-wider text-black">
                {tx}
              </span>
            )}
            <span className="text-white/45">
              {formatDateTime(posted)} · {timeAgo(posted)}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {listingTitle(r)}
          </h1>
          <p className="mt-1.5 text-white/60">{listingPlace(r) || (allLocalities(r).length > 1 ? "Any of these localities:" : "Location not specified")}</p>
          <LocalityChips list={allLocalities(r)} dark />

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-2xl bg-white/[0.06] px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">
                  {f.label}
                </p>
                <p className="mt-0.5 font-semibold">{f.value || "—"}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Who asked */}
      <div className="flex flex-col gap-4 border-t border-white/10 bg-white/[0.03] px-6 py-4 sm:flex-row sm:items-center sm:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {poster.name || "Unknown broker"}
              {poster.companyName && (
                <span className="font-normal text-white/50"> · {poster.companyName}</span>
              )}
            </p>
            <p className="truncate text-sm text-white/55">
              <span className="tabular-nums">{formatPhone(poster.phone) || "No phone"}</span>
              {poster.groupName && <> · via {poster.groupName}</>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ContactActions tone="dark" phone={poster.phone} size="md" />
          <button
            onClick={onToggle}
            className="h-9 rounded-lg bg-white/10 px-3.5 text-sm font-medium transition hover:bg-white/20"
          >
            {open ? "Hide full requirement" : "Full requirement"}
          </button>
        </div>
      </div>

      {open && (
        <div className="fade-up space-y-6 bg-lx-card p-6 text-lx-fg sm:p-8">
          <ListingDetails listing={r} />
          <RawMessage text={r.rawMessage} />
        </div>
      )}
    </section>
  );
}

function DetailSkeleton() {
  return (
    <>
      <div className="mt-4 rounded-3xl bg-lx-card p-8">
        <ShimmerBlock className="h-5 w-40" />
        <ShimmerBlock className="mt-5 h-9 w-2/3" />
        <ShimmerBlock className="mt-3 h-4 w-1/3" />
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <ShimmerBlock key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
      <ShimmerBlock className="mt-10 h-6 w-56" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <ShimmerBlock key={i} className="h-12 rounded-xl" />
        ))}
      </div>
      <div className="mt-4 space-y-4">
        <InventoryCardSkeleton />
        <InventoryCardSkeleton />
      </div>
    </>
  );
}
