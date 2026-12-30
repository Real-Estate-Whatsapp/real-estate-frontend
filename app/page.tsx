"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api, { apiErrorMessage, isAuthError } from "@/lib/api";
import { clearUserSession, useUserSession } from "@/lib/userAuth";
import { isAdmin } from "@/lib/auth";
import ListingCard from "@/components/home/ListingCard";
import ListingDrawer from "@/components/home/ListingDrawer";
import FilterSelect from "@/components/home/FilterSelect";
import { ShimmerBlock } from "@/components/admin/Shimmer";
import type { InventoryPage, PublicListing } from "@/components/home/types";

const PAGE_SIZE = 12;

const TABS = [
  { key: "", label: "All" },
  { key: "sell", label: "Buy" }, // buyers browse what's for sale
  { key: "rent", label: "Rent" },
];

const TYPE_OPTIONS = [
  "apartment",
  "builder-floor",
  "independent-house",
  "villa",
  "plot",
  "shop",
  "retail",
  "office",
  "warehouse",
].map((v) => ({ value: v, label: v.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) }));

const BHK_OPTIONS = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} BHK` }));

const FURNISHING_OPTIONS = [
  { value: "unfurnished", label: "Unfurnished" },
  { value: "semi-furnished", label: "Semi-furnished" },
  { value: "fully-furnished", label: "Fully furnished" },
];

const BUDGET_OPTIONS = [
  { value: "5000000", label: "Up to ₹50 L" },
  { value: "10000000", label: "Up to ₹1 Cr" },
  { value: "20000000", label: "Up to ₹2 Cr" },
  { value: "50000000", label: "Up to ₹5 Cr" },
  { value: "100000000", label: "Up to ₹10 Cr" },
];

const RENT_OPTIONS = [
  { value: "25000", label: "Up to ₹25k/mo" },
  { value: "50000", label: "Up to ₹50k/mo" },
  { value: "100000", label: "Up to ₹1 L/mo" },
  { value: "200000", label: "Up to ₹2 L/mo" },
];

interface Filters {
  transactionType: string;
  type: string;
  segment: string;
  bedrooms: string;
  furnishing: string;
  max: string;
  locality: string;
}

const EMPTY: Filters = { transactionType: "", type: "", segment: "", bedrooms: "", furnishing: "", max: "", locality: "" };

export default function Home() {
  const router = useRouter();
  const { user, ready } = useUserSession();
  const signedIn = !!user || (ready && isAdmin());

  // Nothing is visible without logging in.
  useEffect(() => {
    if (ready && !signedIn) router.replace("/login");
  }, [ready, signedIn, router]);

  if (!ready || !signedIn) {
    return <div className="min-h-screen bg-lx-bg" />;
  }
  return <Browse firstName={user?.name?.split(" ")[0]} />;
}

function Browse({ firstName }: { firstName?: string }) {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<Filters>(EMPTY);

  const [items, setItems] = useState<PublicListing[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<PublicListing | null>(null);
  // Localities (Proptally names) that have listings, busiest first.
  const [localities, setLocalities] = useState<{ value: string; label: string }[]>([]);
  useEffect(() => {
    api
      .get<{ locality: string; count: number }[]>("/api/inventory/localities")
      .then((res) => setLocalities(res.data.map((l) => ({ value: l.locality, label: `${l.locality} (${l.count})` }))))
      .catch(() => setLocalities([]));
  }, []);

  const requestId = useRef(0);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const set = (key: keyof Filters) => (v: string) =>
    setFilters((f) => ({ ...f, [key]: v, ...(key === "transactionType" ? { max: "" } : {}) }));

  const load = useCallback(
    async (nextPage: number) => {
      const id = ++requestId.current;
      setLoading(true);
      setError("");
      const isRent = filters.transactionType === "rent";
      try {
        const res = await api.get<InventoryPage>("/api/inventory", {
          params: {
            page: nextPage,
            limit: PAGE_SIZE,
            listingType: "inventory",
            search: q || undefined,
            transactionType: filters.transactionType || undefined,
            type: filters.type || undefined,
            segment: filters.segment || undefined,
            // The API's plain `bedrooms` param is ignored; an exact range works.
            minBedrooms: filters.bedrooms || undefined,
            maxBedrooms: filters.bedrooms || undefined,
            furnishing: filters.furnishing || undefined,
            locality: filters.locality || undefined,
            maxPrice: !isRent && filters.max ? filters.max : undefined,
            maxRent: isRent && filters.max ? filters.max : undefined,
          },
        });
        if (id !== requestId.current) return;
        const d = res.data;
        setItems((prev) => {
          if (nextPage === 1) return d.data;
          const seen = new Set(prev.map((p) => p._id));
          return [...prev, ...d.data.filter((x) => !seen.has(x._id))];
        });
        setPage(nextPage);
        setTotal(d.total);
        setHasMore(nextPage < d.totalPages);
      } catch (err) {
        if (id !== requestId.current) return;
        if (isAuthError(err)) {
          clearUserSession();
          window.location.href = "/login";
          return;
        }
        setError(apiErrorMessage(err, "Could not load properties"));
        setHasMore(false);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [q, filters],
  );

  // New search / filters → start again from page 1.
  useEffect(() => {
    setItems([]);
    setHasMore(true);
    load(1);
  }, [load]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && page > 0) load(page + 1);
      },
      { rootMargin: "600px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loading, page, load]);

  const activeCount = Object.values(filters).filter(Boolean).length - (filters.transactionType ? 1 : 0);
  const closeDrawer = useCallback(() => setOpen(null), []);

  return (
    <div className="min-h-screen bg-lx-bg font-sans text-lx-fg">
      {/* Hero: text on the left, the residence in an arch frame on the right */}
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(245,200,76,0.22),transparent_65%)]" />
        <div className="pointer-events-none absolute -bottom-56 -left-40 -z-10 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(245,200,76,0.12),transparent_65%)]" />

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-24 pt-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:pt-20">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-lx-gold">
              <span className="h-px w-10 bg-lx-gold" />
              {firstName ? `Welcome, ${firstName}` : "The private collection"}
            </p>
            <h1 className="mt-5 font-display text-[44px] font-semibold leading-[1.04] tracking-tight sm:text-6xl">
              Gurugram&apos;s finest addresses,
              <span className="block bg-gradient-to-r from-[var(--lx-g1)] via-[var(--lx-g2)] to-[var(--lx-g3)] bg-clip-text italic text-transparent">
                curated for you.
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-lx-fg/60">
              Verified homes, penthouses and offices from trusted broker networks, matched to what you&apos;re
              looking for.
            </p>

            <div className="mt-9 inline-flex rounded-full border border-lx-fg/15 bg-lx-fg/[0.03] p-1">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => set("transactionType")(t.key)}
                  className={`rounded-full px-6 py-2 text-sm font-medium transition ${
                    filters.transactionType === t.key
                      ? "bg-gradient-to-r from-[#f5c84c] to-[#d4a017] text-black shadow-[0_6px_20px_-6px_rgba(245,200,76,0.6)]"
                      : "text-lx-fg/65 hover:text-lx-fg"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <dl className="mt-10 flex gap-10 border-t border-lx-fg/10 pt-6">
              {[
                { k: "Listings", v: total === null ? "—" : total.toLocaleString("en-IN") },
                { k: "Brokers", v: "Verified" },
                { k: "Updates", v: "Live" },
              ].map((s) => (
                <div key={s.k}>
                  <dd className="font-display text-2xl font-semibold text-lx-fg">{s.v}</dd>
                  <dt className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-lx-fg/55">{s.k}</dt>
                </div>
              ))}
            </dl>

            <Link
              href="/profile"
              className="group mt-6 inline-flex items-center gap-2 text-sm text-lx-fg/60 transition hover:text-lx-gold"
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#f5c84c]/15 text-lx-gold">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 8 0 0 1 16 0" />
                </svg>
              </span>
              Complete your profile so brokers know what you&apos;re looking for
              <span className="transition group-hover:translate-x-1">→</span>
            </Link>
          </div>

          {/* arch-framed photo */}
          <div className="relative mx-auto hidden w-full max-w-[400px] lg:block">
            <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-t-full border border-[#d4a017]/70" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-full shadow-[0_40px_80px_-30px_var(--lx-shadow)]">
              <Image
                src="/brand/penthouse-pool.webp"
                alt="Rooftop infinity pool at dusk"
                fill
                priority
                sizes="400px"
                className="fx-kenburns object-cover object-[58%_50%]"
              />
            </div>
            <div className="absolute -left-8 bottom-10 rounded-2xl border border-[#d4a017]/40 bg-lx-panel px-4 py-3 shadow-[0_20px_40px_-20px_var(--lx-shadow)] backdrop-blur">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lx-gold">Curated living</p>
              <p className="mt-0.5 font-display text-lg font-semibold">Penthouses &amp; villas</p>
              <p className="text-xs text-lx-fg/55">Across Gurugram</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search panel overlapping the hero */}
      <div className="relative z-10 mx-auto -mt-6 max-w-6xl px-4 sm:px-6">
        <div className="rounded-[26px] p-px [background:linear-gradient(120deg,rgba(245,200,76,0.55),rgba(255,255,255,0.06)_35%,rgba(255,255,255,0.06)_65%,rgba(245,200,76,0.35))] shadow-[0_30px_80px_-30px_var(--lx-shadow)]">
          <div className="rounded-[25px] bg-lx-panel p-4 backdrop-blur-xl sm:p-5">
            <div className="relative">
              <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-lx-gold" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search a locality, sector, society or project…"
                className="w-full rounded-2xl border border-lx-fg/10 bg-lx-fg/[0.04] py-4 pl-14 pr-10 text-base text-lx-fg outline-none transition placeholder:text-lx-fg/50 focus:border-[#f5c84c]/60 focus:bg-lx-fg/[0.06] focus:ring-4 focus:ring-[#f5c84c]/10"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-lg text-lx-fg/55 hover:bg-lx-fg/10 hover:text-lx-fg"
                >
                  ×
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {localities.length > 0 && (
                <FilterSelect label="Locality" value={filters.locality} onChange={set("locality")} options={localities} />
              )}
              <FilterSelect label="Property type" value={filters.type} onChange={set("type")} options={TYPE_OPTIONS} />
              <FilterSelect
                label="Segment"
                value={filters.segment}
                onChange={set("segment")}
                options={[
                  { value: "residential", label: "Residential" },
                  { value: "commercial", label: "Commercial" },
                ]}
              />
              <FilterSelect label="BHK" value={filters.bedrooms} onChange={set("bedrooms")} options={BHK_OPTIONS} />
              <FilterSelect label="Furnishing" value={filters.furnishing} onChange={set("furnishing")} options={FURNISHING_OPTIONS} />
              <FilterSelect
                label={filters.transactionType === "rent" ? "Rent" : "Budget"}
                value={filters.max}
                onChange={set("max")}
                options={filters.transactionType === "rent" ? RENT_OPTIONS : BUDGET_OPTIONS}
              />
              {activeCount > 0 && (
                <button
                  onClick={() => setFilters((f) => ({ ...EMPTY, transactionType: f.transactionType }))}
                  className="rounded-full px-3 py-2 text-sm font-medium text-lx-gold/80 hover:text-lx-gold"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-16 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lx-fg/50">The collection</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">
              {total === null ? (
                <ShimmerBlock dark className="h-8 w-56" />
              ) : (
                <>
                  <span className="text-lx-gold">{total.toLocaleString("en-IN")}</span>{" "}
                  {total === 1 ? "residence" : "residences"}
                </>
              )}
            </h2>
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-lx-fg/45">Newest first</span>
        </div>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-500">
            <span>{error}</span>
            <button onClick={() => load(items.length ? page + 1 : 1)} className="font-medium underline underline-offset-2">
              Retry
            </button>
          </div>
        )}

        {!loading && items.length === 0 && !error ? (
          <div className="rounded-[26px] border border-dashed border-lx-fg/10 px-6 py-24 text-center">
            <p className="font-display text-2xl">Nothing here yet</p>
            <p className="mt-2 text-sm text-lx-fg/55">Try another locality or clear some filters.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => (
              <ListingCard key={it._id} item={it} onOpen={() => setOpen(it)} />
            ))}
            {loading &&
              Array.from({ length: items.length ? 3 : 6 }).map((_, i) => <ListingCardSkeleton key={`s${i}`} />)}
          </div>
        )}

        <div ref={sentinel} className="h-px" />

        {!hasMore && items.length > 0 && (
          <div className="mt-16 flex items-center justify-center gap-4 text-xs uppercase tracking-[0.25em] text-lx-fg/45">
            <span className="h-px w-12 bg-lx-fg/15" />
            End of collection · {items.length}
            <span className="h-px w-12 bg-lx-fg/15" />
          </div>
        )}
      </main>

      <ListingDrawer item={open} onClose={closeDrawer} />
    </div>
  );
}

/** Same shape as ListingCard. */
function ListingCardSkeleton() {
  return (
    <div className="flex flex-col rounded-[22px] border border-lx-fg/[0.07] bg-lx-card p-6">
      <div className="flex justify-between">
        <ShimmerBlock dark className="h-5 w-20 rounded-full" />
        <ShimmerBlock dark className="h-4 w-12" />
      </div>
      <ShimmerBlock dark className="mt-5 h-7 w-3/4" />
      <ShimmerBlock dark className="mt-2 h-4 w-1/2" />
      <ShimmerBlock dark className="mt-5 h-8 w-32" />
      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-lx-fg/[0.06] pt-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5">
            <ShimmerBlock dark className="h-2.5 w-10" />
            <ShimmerBlock dark className="h-4 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3 border-t border-lx-fg/[0.06] pt-4">
        <div className="flex-1 space-y-1.5">
          <ShimmerBlock dark className="h-3.5 w-24" />
          <ShimmerBlock dark className="h-3 w-20" />
        </div>
        <ShimmerBlock dark className="h-8 w-8 rounded-lg" />
        <ShimmerBlock dark className="h-8 w-8 rounded-lg" />
      </div>
    </div>
  );
}
