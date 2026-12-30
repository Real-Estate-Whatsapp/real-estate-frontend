"use client";

import Logo from "@/components/Logo";
import ConfirmDialog from "@/components/ConfirmDialog";
import ThemeToggle from "@/components/ThemeToggle";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AdminUser,
  clearAdminSession,
  clearAuthToken,
  isAdminEmail,
} from "@/lib/auth";

const SESSION_KEY = "proptally_admin_session";
const SERVER = "__server__";

// Session lives in localStorage: read it as an external store so the server
// render (no session yet) and the client render stay consistent.
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const getSnapshot = () => localStorage.getItem(SESSION_KEY) ?? "";
const getServerSnapshot = () => SERVER;

const parseSession = (raw: string): AdminUser | null => {
  if (!raw || raw === SERVER) return null;
  try {
    const s = JSON.parse(raw) as AdminUser;
    return s && s.token ? s : null;
  } catch {
    return null;
  }
};

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/data", label: "Data AI" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";

  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = raw !== SERVER;
  const session = useMemo(() => parseSession(raw), [raw]);
  const allowed = !!session && isAdminEmail(session.email);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    if (!ready || isLogin || allowed) return;
    clearAdminSession();
    router.replace("/admin/login");
  }, [ready, isLogin, allowed, router]);

  if (isLogin) return <div className="font-sans">{children}</div>;

  if (!ready || !session || !allowed) {
    return <div className="min-h-screen bg-lx-bg" />;
  }

  const logout = () => {
    clearAdminSession();
    clearAuthToken();
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-screen bg-lx-bg font-sans text-lx-fg">
      <header className="sticky top-0 z-30 border-b border-lx-fg/5 bg-lx-bg/80 backdrop-blur-md">
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#d4a017]/60 to-transparent" />
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5">
            <Logo tone="auto" size="sm" />
            <span className="flex items-center gap-1 rounded-full border border-[#d4a017]/50 bg-[#f5c84c]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-lx-gold">
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor"><path d="M3 18h18l-1.5-9-4.5 4-3-7-3 7-4.5-4L3 18zm0 2h18v2H3v-2z" /></svg>
              Admin
            </span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            {NAV.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm transition ${
                    active
                      ? "bg-gradient-to-r from-[#f5c84c] to-[#d4a017] font-semibold text-black shadow-[0_6px_18px_-8px_rgba(245,200,76,0.8)]"
                      : "text-lx-fg/55 hover:text-lx-fg"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">
                {session.name || "Admin"}
              </p>
              <p className="text-xs leading-tight text-lx-fg/58">
                {session.email}
              </p>
            </div>
            <ThemeToggle />
            <button
              onClick={() => setConfirmLogout(true)}
              className="rounded-full px-4 py-1.5 text-sm text-lx-fg/60 ring-1 ring-lx-fg/15 transition hover:text-lx-fg hover:ring-[#d4a017]/60"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {children}

      <ConfirmDialog
        open={confirmLogout}
        title="Log out of admin?"
        message="You'll need your email and password to sign in to the admin console again."
        confirmLabel="Log out"
        onConfirm={logout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
