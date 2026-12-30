"use client";

import Logo from "@/components/Logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AdminMenu from "@/components/AdminMenu";
import ThemeToggle from "@/components/ThemeToggle";
import ConfirmDialog from "@/components/ConfirmDialog";
import UserMenu from "@/components/UserMenu";
import { useState } from "react";
import { clearUserSession, useUserSession } from "@/lib/userAuth";

/** Pages that render their own full-screen layout instead of this header. */
const OWN_LAYOUT = ["/admin", "/login", "/signup", "/forgot-password", "/reset-password"];

/** Public site header with normal-user login / signup. */
export default function SiteHeader() {
  const pathname = usePathname() || "/";
  const { user, ready } = useUserSession();
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (OWN_LAYOUT.some((p) => pathname.startsWith(p))) return null;

  const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`;

  return (
    <div className="sticky top-0 z-40 border-b border-lx-fg/[0.06] bg-lx-bg/85 backdrop-blur-xl">
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#f5c84c]/40 to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 text-lx-fg">
            <Logo tone="auto" size="sm" />
          </Link>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {!ready ? (
              // Same footprint as the buttons, so nothing jumps after load.
              <span className="h-9 w-40" />
            ) : user ? (
              <UserMenu name={user.name} email={user.email} onLogout={() => setConfirmLogout(true)} />
            ) : (
              <>
                <Link
                  href={`/login${next}`}
                  className="rounded-full px-4 py-2 text-sm font-medium text-lx-fg/75 transition hover:text-lx-gold"
                >
                  Log in
                </Link>
                <Link
                  href={`/signup${next}`}
                  className="rounded-full bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-5 py-2 text-sm font-semibold text-black shadow-[0_6px_20px_-6px_rgba(245,200,76,0.6)] transition hover:brightness-110"
                >
                  Sign up
                </Link>
              </>
            )}
            <AdminMenu />
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        message="You'll need to log in again to browse properties."
        confirmLabel="Log out"
        onConfirm={() => {
          setConfirmLogout(false);
          clearUserSession();
        }}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
