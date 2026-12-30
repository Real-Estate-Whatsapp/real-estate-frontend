"use client";

import { useState } from "react";
import ContactActions from "./ContactActions";
import { MatchRing } from "./MatchBadges";
import { listingPlace, listingTitle } from "./RequirementRow";
import type { Listing, MatchDetail, MatchedInventory } from "./types";
import {
  formatArea,
  formatBudget,
  formatDateTime,
  formatINR,
  formatPhone,
  humanize,
  timeAgo,
  TRANSACTION_LABEL,
} from "@/lib/format";

const MONEY_KEYS = new Set([
  "price",
  "rent",
  "deposit",
  "maintenance",
  "bookingAmount",
  "pricePerSqft",
  "bookingRate",
  "tpr",
]);

const SECTIONS: { key: keyof Omit<Listing, "poster">; title: string }[] = [
  { key: "project", title: "Project" },
  { key: "address", title: "Location" },
  { key: "configuration", title: "Configuration" },
  { key: "area", title: "Area" },
  { key: "building", title: "Building" },
  { key: "financial", title: "Pricing" },
  { key: "amenities", title: "Amenities" },
  { key: "legal", title: "Legal" },
  { key: "payment", title: "Payment" },
  { key: "plotDetails", title: "Plot details" },
  { key: "condition", title: "Condition" },
  { key: "media", title: "Media" },
  { key: "requirement", title: "Requirement" },
];

const isEmpty = (v: unknown) =>
  v === undefined ||
  v === null ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && !Array.isArray(v) && Object.keys(v as object).length === 0);

/** Render any listing value as readable text. */
export function formatValue(key: string, v: unknown, unit?: string): string {
  if (isEmpty(v)) return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("min" in o || "max" in o) {
      return formatBudget(o as { min?: number; max?: number }) || "—";
    }
    return Object.entries(o)
      .filter(([, x]) => !isEmpty(x))
      .map(([k, x]) => `${humanize(k)}: ${formatValue(k, x)}`)
      .join(" · ");
  }
  if (MONEY_KEYS.has(key)) return formatINR(v) || String(v);
  if (["superBuiltup", "carpet", "plot"].includes(key)) return formatArea(v, unit) || String(v);
  if (typeof v === "string") return humanize(v);
  return String(v);
}

function DetailSection({ title, data, unit }: { title: string; data: Record<string, unknown>; unit?: string }) {
  const rows = Object.entries(data).filter(([k, v]) => !isEmpty(v) && k !== "unit");
  if (rows.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-lx-fg/55">
        {title}
      </h4>
      <dl className="divide-y divide-lx-fg/[0.05] rounded-xl bg-lx-fg/[0.035]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-3 py-2 text-sm">
            <dt className="text-lx-fg/50">{humanize(k)}</dt>
            <dd className="text-right font-medium">{formatValue(k, v, unit)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** All non-empty sections of a listing as key/value tables. */
export function ListingDetails({ listing }: { listing: Omit<Listing, "poster"> }) {
  const sections = SECTIONS.filter((s) => !isEmpty(listing[s.key]));
  if (sections.length === 0) {
    return <p className="text-sm text-lx-fg/58">No structured details were extracted.</p>;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {sections.map((s) => (
        <DetailSection
          key={s.key}
          title={s.title}
          data={listing[s.key] as Record<string, unknown>}
          unit={listing.area?.unit}
        />
      ))}
    </div>
  );
}

export function RawMessage({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div>
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-lx-fg/55">
        Original message
      </h4>
      <div className="whitespace-pre-wrap rounded-xl rounded-tl-sm bg-emerald-500/10 px-4 py-3 text-sm leading-relaxed text-lx-fg/80">
        {text}
      </div>
    </div>
  );
}

function MatchBreakdown({ details }: { details: MatchDetail[] }) {
  return (
    <div>
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-lx-fg/55">
        Match breakdown
      </h4>
      <div className="overflow-hidden rounded-xl ring-1 ring-lx-fg/[0.06]">
        <div className="grid grid-cols-[1.5rem_1fr_1fr_1fr] gap-3 bg-lx-fg/[0.035] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-lx-fg/55">
          <span />
          <span>Field</span>
          <span>Wanted</span>
          <span>This inventory</span>
        </div>
        {details.map((d, i) => (
          <div
            key={`${d.field}-${i}`}
            className="grid grid-cols-[1.5rem_1fr_1fr_1fr] items-center gap-3 border-t border-lx-fg/[0.05] px-3 py-2 text-sm"
          >
            <span
              className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
                d.matched ? "bg-emerald-500/15 text-emerald-600" : "bg-red-500/100/15 text-red-500"
              }`}
            >
              {d.matched ? "✓" : "✕"}
            </span>
            <span className="text-lx-fg/60">{d.field}</span>
            <span className="font-medium">{formatValue(d.field, d.requirementValue)}</span>
            <span className={d.matched ? "font-medium" : "font-medium text-red-500"}>
              {d.field === "Budget"
                ? formatINR(d.inventoryValue) || "—"
                : formatValue(d.field, d.inventoryValue)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function InventoryCard({ inv, wanted = [] }: { inv: MatchedInventory; wanted?: string[] }) {
  // Which of the requirement's localities this property is in.
  const inWanted = wanted.length > 1 ? wanted.find((w) => w.toLowerCase() === (inv.address?.locality ?? "").toLowerCase()) : null;
  const [open, setOpen] = useState(false);
  const { poster } = inv;
  const tx = inv.transactionType ? TRANSACTION_LABEL[inv.transactionType] : null;
  const price =
    formatINR(inv.financial?.price) ||
    (formatINR(inv.financial?.rent) ? `${formatINR(inv.financial?.rent)}/mo` : null);
  const area =
    formatArea(inv.area?.superBuiltup, inv.area?.unit) ||
    formatArea(inv.area?.carpet, inv.area?.unit) ||
    formatArea(inv.area?.plot, inv.area?.unit);
  const floor =
    inv.address?.floor !== undefined && inv.address?.floor !== null
      ? `${inv.address.floor}${inv.building?.totalFloors ? ` of ${inv.building.totalFloors}` : ""}`
      : inv.address?.floorType
        ? humanize(inv.address.floorType)
        : null;
  const posted = poster.postedAt || inv.createdAt;
  const misses = inv.matchDetails.filter((d) => !d.matched);

  const facts = [
    { label: "Price", value: price },
    { label: "Area", value: area },
    { label: "Furnishing", value: inv.building?.furnishing ? humanize(inv.building.furnishing) : null },
    { label: "Floor", value: floor },
  ];

  return (
    <article className="fade-up overflow-hidden rounded-2xl border border-lx-fg/5 bg-lx-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-lg font-semibold leading-snug tracking-tight">
              <span className="flex items-center gap-1.5">
                <span className="relative inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-black shadow-[0_0_12px_rgba(212,160,23,0.55)] motion-safe:animate-[lxGlow_2s_ease-in-out_infinite]">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-black/70 motion-safe:animate-ping" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-black" />
                  </span>
                  Inventory
                </span>
                {tx && (
                  <span
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white motion-safe:animate-[lxGlow_2s_ease-in-out_infinite] ${
                      tx === "Rent"
                        ? "bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.6)]"
                        : "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.6)]"
                    }`}
                  >
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-white motion-safe:animate-ping" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                    {tx === "Rent" ? "For Rent" : tx === "Sell" ? "For Sale" : tx}
                  </span>
                )}
              </span>
              {listingTitle(inv)}
            </p>
            <p className="mt-0.5 text-sm text-lx-fg/55">
              {[listingPlace(inv), inv.address?.unitNumber, inv.address?.block && `Block ${inv.address.block}`, inv.address?.tower && `Tower ${inv.address.tower}`]
                .filter(Boolean)
                .join(" · ") || "Location not specified"}
            </p>
            {inWanted && (
              <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#f5c84c]/12 px-2.5 py-0.5 text-xs font-medium text-lx-gold ring-1 ring-[#d4a017]/35">
                In {inWanted}
              </p>
            )}
            {misses.length > 0 && (
              <p className="mt-2 text-xs text-lx-fg/58">
                Differs on{" "}
                <span className="font-medium text-lx-fg/65">
                  {misses.map((m) => m.field).join(", ")}
                </span>
              </p>
            )}
          </div>
          <MatchRing pct={inv.matchPercentage} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label}>
              <p className="text-[11px] font-medium uppercase tracking-wider text-lx-fg/55">
                {f.label}
              </p>
              <p className="mt-0.5 text-sm font-semibold">{f.value || "—"}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Posted by */}
      <div className="flex flex-col gap-3 border-t border-lx-fg/5 bg-lx-fg/[0.025] px-5 py-3.5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm">
              <span className="text-lx-fg/58">Posted by </span>
              <span className="font-semibold">{poster.name || "Unknown broker"}</span>
              {poster.companyName && <span className="text-lx-fg/58"> · {poster.companyName}</span>}
            </p>
            <p className="truncate text-xs text-lx-fg/50">
              <span className="font-medium tabular-nums text-lx-fg/70">
                {formatPhone(poster.phone) || "No phone"}
              </span>
              {poster.groupName && <> · {poster.groupName}</>}
              {posted && <> · {formatDateTime(posted)} ({timeAgo(posted)})</>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ContactActions tone="dark" phone={poster.phone} size="md" />
          <button
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-3.5 text-sm font-semibold text-black transition hover:brightness-110"
            aria-expanded={open}
          >
            {open ? "Hide details" : "Full details"}
            <svg viewBox="0 0 24 24" className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Always visible: why this listing scored what it did. */}
      {inv.matchDetails?.length > 0 && (
        <div className="border-t border-lx-fg/5 px-5 pb-5 pt-4">
          <MatchBreakdown details={inv.matchDetails} />
        </div>
      )}

      {open && (
        <div className="fade-up space-y-6 border-t border-lx-fg/5 p-5">
          <ListingDetails listing={inv} />
          <RawMessage text={inv.rawMessage} />
        </div>
      )}
    </article>
  );
}
