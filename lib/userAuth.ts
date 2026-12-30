"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * Normal (non-admin) user session. Kept separate from the admin session in
 * lib/auth.ts so logging in on the public site never grants admin pages.
 */
export interface UserSession {
  _id: string;
  name: string;
  email: string;
  phone: string;
  token: string;
}

const KEY = "proptally_user_session";
const EVENT = "proptally-user-session";

export const setUserSession = (s: UserSession) => {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event(EVENT));
};

export const clearUserSession = () => {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
};

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
};

const SERVER = "__server__";

/** Current user session; `ready` is false during the server render. */
export function useUserSession() {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) ?? "",
    () => SERVER,
  );
  const user = useMemo<UserSession | null>(() => {
    if (!raw || raw === SERVER) return null;
    try {
      const s = JSON.parse(raw) as UserSession;
      return s && s.token ? s : null;
    } catch {
      return null;
    }
  }, [raw]);
  return { user, ready: raw !== SERVER };
}

/** Only allow same-site relative redirects after login. */
export const safeNext = (next: string | null | undefined) =>
  next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
