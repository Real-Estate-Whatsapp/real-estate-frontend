import type { BucketKey } from "./types";

export const BUCKETS: {
  key: BucketKey;
  label: string;
  short: string;
  dot: string;
  text: string;
  bg: string;
  ring: string;
}[] = [
  {
    key: "exact",
    label: "100% Match",
    short: "100%",
    dot: "bg-emerald-500",
    text: "text-emerald-600",
    bg: "bg-emerald-500/10",
    ring: "ring-emerald-500/30",
  },
  {
    key: "ninety",
    label: "90%+ Match",
    short: "90%",
    dot: "bg-sky-500",
    text: "text-sky-500",
    bg: "bg-sky-500/10",
    ring: "ring-sky-500/30",
  },
  {
    key: "eighty",
    label: "80%+ Match",
    short: "80%",
    dot: "bg-amber-500",
    text: "text-amber-600",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/30",
  },
  {
    key: "close",
    label: "60%+ Match",
    short: "60%",
    dot: "bg-violet-500",
    text: "text-violet-600",
    bg: "bg-violet-500/10",
    ring: "ring-violet-500/30",
  },
];

/** Compact tiles: count of 100% / 90% / 80% / 60% recommendations. */
export function MatchCountTiles({
  counts,
}: {
  counts: Partial<Record<BucketKey, number>>;
}) {
  return (
    <div className="flex gap-1.5">
      {BUCKETS.map((b) => {
        const n = counts[b.key] || 0;
        const empty = n === 0;
        return (
          <div
            key={b.key}
            title={`${n} inventory at ${b.label}`}
            className={`flex w-[4.2rem] flex-col items-center rounded-2xl py-2 ring-1 ring-inset ${
              empty ? "bg-lx-fg/[0.025] text-lx-fg/40 ring-lx-fg/[0.06]" : `${b.bg} ${b.text} ${b.ring}`
            }`}
          >
            <span className="font-display text-xl font-semibold leading-tight tabular-nums">{n}</span>
            <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
              {b.short}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Circular progress ring with the match percentage in the middle. */
export function MatchRing({ pct }: { pct: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const color = pct === 100 ? "#10b981" : pct >= 90 ? "#0ea5e9" : "#f59e0b";
  return (
    <div className="relative h-14 w-14 shrink-0">
      <svg viewBox="0 0 52 52" className="h-14 w-14 -rotate-90">
        <circle cx="26" cy="26" r={r} fill="none" stroke="#efede7" strokeWidth="5" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[13px] font-semibold tabular-nums">
        {pct}%
      </span>
    </div>
  );
}
