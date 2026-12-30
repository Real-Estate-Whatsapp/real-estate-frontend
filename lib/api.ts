import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

const tokenFrom = (key: string): string | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw).token as string) || null : null;
  } catch {
    return null;
  }
};

// Attach the right login token to every request: the admin token for admin
// endpoints, otherwise the normal user's token (falling back to an admin's,
// so a signed-in admin can also browse the site).
api.interceptors.request.use((config) => {
  if (typeof window === "undefined") return config;
  const url = config.url || "";
  const admin = tokenFrom("proptally_admin_session");
  const user = tokenFrom("proptally_user_session");
  const token = url.startsWith("/api/admin") ? admin : user || admin;
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

export default api;

/** Pull a readable message out of an axios error. */
export const apiErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { message?: string | string[] } | undefined)?.message;
    if (Array.isArray(msg)) return msg.join(", ");
    if (msg) return msg;
  }
  return fallback;
};

/** True when the API rejected the session (expired / not an admin). */
export const isAuthError = (err: unknown): boolean =>
  axios.isAxiosError(err) &&
  (err.response?.status === 401 || err.response?.status === 403);
