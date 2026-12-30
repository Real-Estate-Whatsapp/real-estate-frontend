import api from "./api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

export const ADMIN_EMAILS = [
  "b@terragi.in",
  "navin@terragi.in",
  "sahil.verma@terragi.in",
];

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  token: string;
}

export const isAdminEmail = (email: string): boolean => {
  return ADMIN_EMAILS.includes((email || "").toLowerCase().trim());
};

export const getAdminSession = (): AdminUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("proptally_admin_session");
    if (!raw) return null;
    const session = JSON.parse(raw) as AdminUser;
    return session && session.token ? session : null;
  } catch {
    return null;
  }
};

export const setAdminSession = (session: AdminUser): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem("proptally_admin_session", JSON.stringify(session));
};

export const clearAdminSession = (): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem("proptally_admin_session");
};

export const isAdmin = (): boolean => {
  const session = getAdminSession();
  return !!session && isAdminEmail(session.email);
};

export const setAuthToken = (token: string): void => {
  api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
};

export const clearAuthToken = (): void => {
  delete api.defaults.headers.common["Authorization"];
};

// Restore auth token from session on module load (shared lib/api instance)
if (typeof window !== "undefined") {
  const session = getAdminSession();
  if (session) {
    setAuthToken(session.token);
  }
}

// Re-export the shared axios instance so all pages import the same client
export { default as api } from "./api";