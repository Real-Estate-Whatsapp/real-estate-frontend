// Shared formatting helpers for the admin dashboard.

export const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** ₹1.25 Cr / ₹45 L / ₹45,000 */
export const formatINR = (value: unknown): string | null => {
  const n = toNum(value);
  if (n === null || n <= 0) return null;
  if (n >= 1e7) return `₹${trim(n / 1e7)} Cr`;
  if (n >= 1e5) return `₹${trim(n / 1e5)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

const trim = (n: number) =>
  n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export const formatBudget = (b?: { min?: number; max?: number } | null): string | null => {
  if (!b) return null;
  const min = formatINR(b.min);
  const max = formatINR(b.max);
  if (min && max) return min === max ? min : `${min} – ${max}`;
  if (max) return `Up to ${max}`;
  if (min) return `From ${min}`;
  return null;
};

export const formatArea = (value: unknown, unit?: string): string | null => {
  const n = toNum(value);
  if (n === null || n <= 0) return null;
  return `${n.toLocaleString("en-IN")} ${unit || "sqft"}`;
};

export const humanize = (s?: string | null): string => {
  if (!s) return "";
  return s
    .replace(/[-_]/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

export const TRANSACTION_LABEL: Record<string, string> = {
  buy: "Buy",
  sell: "Sell",
  rent: "Rent",
  selfRent: "Rent",
  selfrent: "Rent",
};

export const formatTime = (d?: string | Date | null): string => {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

export const formatDate = (d?: string | Date | null): string => {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatDateTime = (d?: string | Date | null): string =>
  d ? `${formatDate(d)}, ${formatTime(d)}` : "";

export const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** "Today" / "Yesterday" / "Mon, 20 Dec 2026" — used for feed section headers. */
export const dayLabel = (d: string | Date): string => {
  const date = startOfDay(new Date(d)).getTime();
  const today = startOfDay(new Date()).getTime();
  const diff = Math.round((today - date) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return new Date(d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const timeAgo = (d?: string | Date | null): string => {
  if (!d) return "";
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
};

export const initials = (name?: string | null): string => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "?";
};

/** Short, stable reference code for a listing, e.g. "PT·4F9A21". */
export const listingRef = (id?: string | null): string =>
  id ? `PT·${id.slice(-6).toUpperCase()}` : "";

/** Digits only, for tel: / wa.me links. */
export const phoneDigits = (phone?: string | null): string =>
  (phone || "").replace(/[^\d]/g, "");

export const formatPhone = (phone?: string | null): string => {
  const d = phoneDigits(phone);
  if (d.length === 12 && d.startsWith("91")) {
    return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  }
  return phone || "";
};
