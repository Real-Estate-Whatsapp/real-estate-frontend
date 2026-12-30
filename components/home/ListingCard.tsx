import ContactActions from "@/components/admin/ContactActions";
import { listingPlace, listingTitle } from "@/components/admin/RequirementRow";
import {
  formatArea,
  formatBudget,
  formatINR,
  formatPhone,
  humanize,
  listingRef,
  timeAgo,
  TRANSACTION_LABEL,
} from "@/lib/format";
import type { PublicListing } from "./types";

export const priceLabel = (l: PublicListing): { value: string; note?: string } | null => {
  const rent = formatINR(l.financial?.rent);
  const price = formatINR(l.financial?.price);
  if (l.listingType === "requirement") {
    const b = formatBudget(l.requirement?.premiumBudget);
    return b ? { value: b, note: "budget" } : null;
  }
  if (price) return { value: price };
  if (rent) return { value: rent, note: "/ month" };
  return null;
};

/** Dark "private collection" card with gold accents. */
export default function ListingCard({
  item,
  onOpen,
}: {
  item: PublicListing;
  onOpen: () => void;
}) {
  const tx = item.transactionType ? TRANSACTION_LABEL[item.transactionType] : null;
  const price = priceLabel(item);
  const area =
    formatArea(item.area?.superBuiltup, item.area?.unit) ||
    formatArea(item.area?.carpet, item.area?.unit) ||
    formatArea(item.area?.plot, item.area?.unit);
  const meta = item.sourceMeta || {};
  const posted = meta.receivedAt || item.createdAt;

  const facts = [
    { k: "Area", v: area },
    { k: "Furnishing", v: item.building?.furnishing ? humanize(item.building.furnishing) : null },
    { k: "Segment", v: item.segment ? humanize(item.segment) : null },
  ].filter((f) => f.v) as { k: string; v: string }[];

  // What the message said about this property, as small chips.
  const b = (item.building ?? {}) as Record<string, unknown>;
  const am = (item.amenities ?? {}) as Record<string, unknown>;
  const ad = item.address ?? {};
  const details = [
    ad.society && ad.society !== item.project?.name ? ad.society : null,
    ad.unitNumber ? ad.unitNumber : null,
    ad.block ? `Block ${ad.block}` : null,
    ad.tower ? `Tower ${ad.tower}` : null,
    typeof b.facing === "string" && b.facing ? `${humanize(b.facing)} facing` : null,
    am.parkFacing === true ? "Park facing" : null,
    am.poolFacing === true ? "Pool facing" : null,
    am.corner === true ? "Corner" : null,
    typeof b.floorPlan === "string" && b.floorPlan ? humanize(b.floorPlan) : null,
  ].filter(Boolean) as string[];

  return (
    <article
      onClick={onOpen}
      className="fade-up group relative flex cursor-pointer flex-col overflow-hidden rounded-[22px] border border-lx-fg/[0.07] bg-[linear-gradient(160deg,var(--lx-card-a)_0%,var(--lx-card-b)_100%)] p-6 text-lx-fg transition duration-300 hover:-translate-y-1 hover:border-[#f5c84c]/40 hover:shadow-[0_24px_60px_-24px_rgba(245,200,76,0.35)]"
    >
      {/* gold hairline on top that brightens on hover */}
      <span className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#f5c84c]/40 to-transparent transition group-hover:via-[#f5c84c]" />

      <div className="flex items-center justify-between">
        {tx ? (
          <span className="rounded-full border border-[#f5c84c]/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-lx-gold">
            {tx === "Sell" ? "For sale" : tx === "Rent" ? "For rent" : tx}
          </span>
        ) : (
          <span />
        )}
        <span className="text-[11px] tracking-wide text-lx-fg/50">{timeAgo(posted)}</span>
      </div>

      {/* engraved reference code, unique per listing */}
      <span
        className="absolute right-5 top-[3.4rem] flex items-center gap-1.5 rounded-md border border-[#d4a017]/30 bg-[#f5c84c]/[0.07] px-2 py-1 font-mono text-[10px] font-semibold tracking-[0.15em] text-lx-gold/80 transition group-hover:border-[#d4a017]/60 group-hover:text-lx-gold"
        title="Property reference — quote this when you call"
      >
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
          <circle cx="7.5" cy="7.5" r="1.5" />
        </svg>
        {listingRef(item._id)}
      </span>

      <h3 className="mt-5 pr-24 font-display text-[22px] font-semibold leading-snug tracking-tight text-lx-fg">
        {listingTitle(item)}
      </h3>
      <p className="mt-1 line-clamp-1 text-sm text-lx-fg/58">
        {listingPlace(item) || "Gurugram"}
      </p>

      <p className="mt-5 font-display text-[28px] font-semibold leading-none text-lx-gold">
        {price ? (
          <>
            {price.value}
            {price.note && <span className="ml-1.5 font-sans text-sm font-normal text-lx-fg/55">{price.note}</span>}
          </>
        ) : (
          <span className="font-sans text-base font-medium text-lx-fg/45">Price on request</span>
        )}
      </p>

      {details.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {details.map((d) => (
            <span key={d} className="rounded-full border border-lx-fg/[0.08] bg-lx-fg/[0.03] px-2.5 py-0.5 text-[11px] font-medium text-lx-fg/70">
              {d}
            </span>
          ))}
        </div>
      )}

      {facts.length > 0 && (
        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-lx-fg/[0.06] pt-4">
          {facts.map((f) => (
            <div key={f.k} className="min-w-0">
              <dt className="text-[10px] uppercase tracking-[0.16em] text-lx-fg/45">{f.k}</dt>
              <dd className="mt-0.5 truncate text-[13px] font-medium text-lx-fg/80">{f.v}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="min-h-5 flex-1" />
      <div className="flex items-center gap-3 border-t border-lx-fg/[0.06] pt-4">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-[0.18em] text-lx-fg/50">Listed by</p>
          <p className="truncate text-sm font-medium text-lx-fg/85">{meta.brokerName || "Verified broker"}</p>
          <p className="truncate text-xs tabular-nums text-lx-fg/55">{formatPhone(meta.phone) || "—"}</p>
        </div>
        <ContactActions phone={meta.phone} tone="dark" />
      </div>
    </article>
  );
}
