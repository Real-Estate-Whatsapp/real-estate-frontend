"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { isAdmin } from "@/lib/auth";

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/**
 * Shown only to a signed-in admin: a shortcut to the dashboard.
 * Normal visitors see nothing — admins reach /admin/login by URL.
 */
export default function AdminMenu() {
  const admin = useSyncExternalStore(subscribe, isAdmin, () => false);
  if (!admin) return null;

  return (
    <Link
      href="/admin/dashboard"
      className="ml-2 hidden rounded-full border border-[#d4a017]/60 px-4 py-2 text-sm font-semibold text-lx-gold transition hover:bg-[#f5c84c] hover:text-black md:block"
    >
      Admin
    </Link>
  );
}
