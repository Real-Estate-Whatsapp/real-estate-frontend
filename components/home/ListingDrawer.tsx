"use client";

import { useEffect } from "react";
import ContactActions from "@/components/admin/ContactActions";
import { ListingDetails, RawMessage } from "@/components/admin/InventoryCard";
import { listingPlace, listingTitle } from "@/components/admin/RequirementRow";
import { formatDateTime, formatPhone, listingRef, TRANSACTION_LABEL } from "@/lib/format";
import { priceLabel } from "./ListingCard";
import type { PublicListing } from "./types";

/** Right-side panel with every detail of one listing. */
export default function ListingDrawer({
  item,
  onClose,
}: {
  item: PublicListing | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [item, onClose]);

  if (!item) return null;

  const meta = item.sourceMeta || {};
  const tx = item.transactionType ? TRANSACTION_LABEL[item.transactionType] : null;
  const price = priceLabel(item);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <aside className="fade-up relative flex h-full w-full max-w-xl flex-col bg-lx-bg text-lx-fg shadow-2xl">
        <div className="relative flex items-start gap-4 bg-[#0f0f13] p-7 text-white">
          <span className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#f5c84c] to-transparent" />
          <div className="min-w-0 flex-1">
            {tx && (
              <span className="rounded-full border border-[#f5c84c]/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f5c84c]">
                {item.listingType === "requirement" ? (tx === "Rent" ? "Want for Rent" : `Want to ${tx}`) : tx}
              </span>
            )}
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight">{listingTitle(item)}</h2>
            <p className="mt-1 font-mono text-[11px] tracking-[0.15em] text-[#f5c84c]/80">REF {listingRef(item._id)}</p>
            <p className="mt-1 text-sm text-white/50">{listingPlace(item) || "Gurugram"}</p>
            {price && (
              <p className="mt-4 font-display text-3xl font-semibold text-[#f5c84c]">
                {price.value}
                {price.note && <span className="ml-1.5 font-sans text-sm font-normal text-white/40">{price.note}</span>}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl text-white/50 ring-1 ring-white/15 transition hover:bg-white/10 hover:text-white"
          >
            ×
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div className="flex items-center gap-3 rounded-2xl bg-lx-card p-4 ring-1 ring-lx-gold/25">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {meta.brokerName || "Broker"}
                {meta.companyName && <span className="font-normal text-lx-fg/58"> · {meta.companyName}</span>}
              </p>
              <p className="truncate text-sm tabular-nums text-lx-fg/55">{formatPhone(meta.phone) || "No phone"}</p>
              <p className="truncate text-xs text-lx-fg/55">
                Posted {formatDateTime(meta.receivedAt || item.createdAt)}
              </p>
            </div>
            <ContactActions tone="dark" phone={meta.phone} size="md" />
          </div>

          <ListingDetails listing={item} />
          <RawMessage text={item.rawMessage} />
        </div>
      </aside>
    </div>
  );
}
