"use client";

import { useEffect, useRef } from "react";

/** Small "are you sure?" modal in the luxury theme. Esc or backdrop = cancel. */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus(); // safe default: Enter cancels
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center px-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="fade-up relative w-full max-w-sm rounded-3xl p-px [background:linear-gradient(140deg,#f5c84c,rgba(212,160,23,0.25)_45%,rgba(255,255,255,0.06)_70%,#b8860b)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]">
        <div className="rounded-[23px] bg-lx-bg p-6 font-sans text-lx-fg">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f5c84c]/15 text-lx-gold">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </div>
          <h2 id="confirm-title" className="mt-4 font-display text-2xl font-semibold tracking-tight">
            {title}
          </h2>
          {message && <p className="mt-1.5 text-sm leading-relaxed text-lx-fg/60">{message}</p>}
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button
              ref={cancelRef}
              onClick={onCancel}
              className="rounded-xl py-2.5 text-sm font-medium text-lx-fg/75 ring-1 ring-lx-fg/15 transition hover:bg-lx-fg/5 hover:text-lx-fg"
            >
              {cancelLabel}
            </button>
            <button
              onClick={onConfirm}
              className="rounded-xl bg-gradient-to-r from-[#f5c84c] to-[#d4a017] py-2.5 text-sm font-semibold text-black shadow-[0_8px_24px_-8px_rgba(245,200,76,0.7)] transition hover:brightness-110"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
