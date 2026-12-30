import Link from "next/link";
import ContactActions from "./ContactActions";
import { MatchCountTiles } from "./MatchBadges";
import type { FeedItem } from "./types";
import {
  formatArea,
  formatBudget,
  formatPhone,
  formatTime,
  humanize,
  timeAgo,
  TRANSACTION_LABEL,
} from "@/lib/format";

/** "3 BHK Apartment" / "Shop" */
export const listingTitle = (l: {
  type?: string;
  configuration?: { bedrooms?: number };
}) => {
  const bhk = l.configuration?.bedrooms ? `${l.configuration.bedrooms} BHK ` : "";
  return `${bhk}${humanize(l.type) || "Property"}`;
};

/** "Sector 65, Gurugram" */
export const listingPlace = (l: {
  address?: { society?: string; locality?: string; localities?: string[]; city?: string };
  project?: { name?: string };
  requirement?: { project?: string };
}) => {
  const many = (l.address?.localities?.length ?? 0) > 1;
  return [
    l.address?.society || l.project?.name || l.requirement?.project,
    // Several localities are shown as chips instead.
    many ? null : l.address?.locality,
    l.address?.city,
  ]
    .filter(Boolean)
    .join(", ");
};

/** The localities a listing names: several when it has a list, else its one. */
export const allLocalities = (l: { address?: { locality?: string; localities?: string[] } }) =>
  l.address?.localities?.length ? l.address.localities : l.address?.locality ? [l.address.locality] : [];

/** Gold chips for a listing's localities; shows `max` and "+N more". */
export function LocalityChips({ list, max = 99, dark = false }: { list: string[]; max?: number; dark?: boolean }) {
  if (list.length < 2) return null;
  const shown = list.slice(0, max);
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {shown.map((l) => (
        <span
          key={l}
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
            dark ? "bg-white/10 text-white/85 ring-white/15" : "bg-[#f5c84c]/10 text-lx-gold ring-[#d4a017]/35"
          }`}
        >
          {l}
        </span>
      ))}
      {list.length > shown.length && (
        <span className={`rounded-full px-2.5 py-0.5 text-xs ${dark ? "text-white/60" : "text-lx-fg/55"}`}>
          +{list.length - shown.length} more
        </span>
      )}
    </div>
  );
}

export default function RequirementRow({ item }: { item: FeedItem }) {
  const { poster } = item;
  const tx = item.transactionType ? TRANSACTION_LABEL[item.transactionType] : null;
  const budget =
    formatBudget(item.requirement?.premiumBudget) ||
    null;
  const area =
    formatArea(item.area?.superBuiltup, item.area?.unit) ||
    formatArea(item.area?.carpet, item.area?.unit) ||
    formatArea(item.area?.plot, item.area?.unit);
  const place = listingPlace(item);
  const posted = poster.postedAt || item.createdAt;
  const hasStrong = item.matchCounts.exact > 0;

  const chips = [area, item.building?.furnishing && humanize(item.building.furnishing), item.segment && humanize(item.segment)].filter(
    Boolean,
  ) as string[];
  const isReqBuy = item.transactionType === "buy";

  return (
    <div
      className={`fade-up group relative overflow-hidden rounded-[22px] border bg-[linear-gradient(160deg,var(--lx-card-a)_0%,var(--lx-card-b)_100%)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-28px_rgba(212,160,23,0.45)] ${
        hasStrong ? "border-[#d4a017]/45" : "border-lx-fg/[0.07] hover:border-[#d4a017]/40"
      }`}
    >
      {/* Whole-card link sits under the content; only the contact buttons sit above it. */}
      <Link
        href={`/admin/dashboard/${item._id}`}
        aria-label={`Open requirement from ${poster.name || "broker"}`}
        className="absolute inset-0 z-0 rounded-[22px]"
      />
      <span className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#f5c84c]/50 to-transparent opacity-0 transition group-hover:opacity-100" />
      {hasStrong && (
        <span className="absolute right-0 top-0 rounded-bl-2xl bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-black">
          ★ 100% match
        </span>
      )}

      {/* Requirement + recommendations */}
      <div className="flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {tx && (
              <span className="rounded-full border border-[#d4a017]/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-lx-gold">
                {isReqBuy ? "Wants to buy" : tx === "Rent" ? "Wants to rent" : tx}
              </span>
            )}
            <span className="text-[11px] tracking-wide text-lx-fg/50">
              {formatTime(posted)} · {timeAgo(posted)}
            </span>
          </div>
          <h3 className="mt-2.5 font-display text-[22px] font-semibold leading-snug tracking-tight">
            {listingTitle(item)}
          </h3>
          <LocalityChips list={allLocalities(item)} max={3} />
          {place && (
            <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-lx-fg/55">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-lx-gold" fill="currentColor">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
              </svg>
              <span className="truncate">{place}</span>
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {budget && (
              <span className="rounded-full bg-[#f5c84c]/15 px-3 py-1 font-display text-sm font-semibold text-lx-gold">
                {budget}
              </span>
            )}
            {chips.map((c) => (
              <span key={c} className="rounded-full bg-lx-fg/[0.05] px-2.5 py-1 text-xs text-lx-fg/65">
                {c}
              </span>
            ))}
          </div>
        </div>

        <div className="shrink-0">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-lx-fg/55 md:text-right">
            Recommended
          </p>
          <MatchCountTiles counts={item.matchCounts} />
        </div>
      </div>

      {/* Who posted it */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-lx-fg/[0.06] bg-lx-fg/[0.015] px-5 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm">
            <span className="text-lx-fg/55">Posted by </span>
            <span className="font-semibold">{poster.name || "Unknown broker"}</span>
            {poster.companyName && <span className="text-lx-fg/58"> · {poster.companyName}</span>}
          </p>
          <p className="truncate text-xs text-lx-fg/50">
            <span className="tabular-nums">{formatPhone(poster.phone) || "No phone"}</span>
            {poster.groupName && <span className="text-emerald-600"> · {poster.groupName}</span>}
          </p>
        </div>
        <div className="pointer-events-auto relative z-10">
          <ContactActions tone="dark" phone={poster.phone} />
        </div>
        <span className="hidden items-center gap-1 text-sm font-medium text-lx-gold sm:flex">
          View matches
          <svg viewBox="0 0 24 24" className="h-4 w-4 transition group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </div>
  );
}
