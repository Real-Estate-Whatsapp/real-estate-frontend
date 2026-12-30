"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Account button in the header: person icon + name (icon only on phones).
 * Opens a menu with "My profile" and "Log out".
 */
export default function UserMenu({
  name,
  email,
  onLogout,
}: {
  name: string;
  email: string;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close on outside click / Esc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const first = name.split(" ")[0] || "Account";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-sm ring-1 transition ${
          open ? "text-lx-fg ring-[#d4a017]" : "text-lx-fg/80 ring-lx-fg/15 hover:ring-[#d4a017]/60"
        }`}
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#f5c84c]/15 text-lx-gold">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        </span>
        <span className="hidden max-w-[9rem] truncate sm:block">{first}</span>
        <svg viewBox="0 0 24 24" className={`h-4 w-4 text-lx-fg/50 transition ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="fade-up absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-2xl border border-lx-fg/10 bg-lx-panel shadow-[0_24px_60px_-20px_var(--lx-shadow)] backdrop-blur-xl"
        >
          <div className="border-b border-lx-fg/[0.07] px-4 py-3.5">
            <p className="truncate font-display text-lg font-semibold">{name}</p>
            <p className="truncate text-xs text-lx-fg/55">{email}</p>
          </div>
          <div className="p-1.5">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-[#f5c84c]/10 ${
                pathname === "/profile" ? "text-lx-gold" : "text-lx-fg/85"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-lx-gold" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
              <span className="flex-1">
                My profile
                <span className="block text-[11px] text-lx-fg/50">Personal details</span>
              </span>
            </Link>
            <button
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-red-500 transition hover:bg-red-500/10"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="m16 17 5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
