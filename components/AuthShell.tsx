import Link from "next/link";
import Logo from "@/components/Logo";
import CityPhotoBackground from "@/components/CityPhotoBackground";

export type AuthTheme = "green" | "gold";

const CARD_BORDER: Record<AuthTheme, string> = {
  green:
    "[background:linear-gradient(140deg,rgba(95,224,138,0.7),rgba(56,189,248,0.25)_40%,rgba(255,255,255,0.08)_60%,rgba(167,139,250,0.5))] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),0_0_60px_-10px_rgba(95,224,138,0.35)]",
  gold:
    "[background:linear-gradient(140deg,#f7d774,rgba(212,160,23,0.45)_35%,rgba(255,255,255,0.08)_60%,#b8860b)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),0_0_70px_-10px_rgba(234,179,8,0.45)]",
};

const BADGE: Record<AuthTheme, { wrap: string; dot: string }> = {
  green: { wrap: "border-[#5fe08a]/30 bg-[#5fe08a]/10 text-[#8ff0b0]", dot: "bg-[#5fe08a]" },
  gold: { wrap: "border-[#f5c84c]/40 bg-[#f5c84c]/10 text-[#ffd970]", dot: "bg-[#f5c84c]" },
};

/** Luxury rooftop photo with a glass card on the left, for all auth pages. */
export default function AuthShell({
  title,
  subtitle,
  children,
  badge,
  theme = "green",
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  badge?: string;
  theme?: AuthTheme;
}) {
  const gold = theme === "gold";
  return (
    <div className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-[#0b1a33] px-4 py-12 font-sans text-white lg:justify-start lg:pl-[7vw]">
      <CityPhotoBackground />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link
            href="/"
            className={`rounded-2xl bg-white/95 px-4 py-2.5 ${
              gold ? "shadow-[0_0_40px_rgba(234,179,8,0.35)] ring-1 ring-[#f5c84c]/60" : "shadow-[0_0_40px_rgba(95,224,138,0.25)]"
            }`}
          >
            <Logo size="sm" />
          </Link>
        </div>

        <div className={`relative rounded-[28px] p-[1px] ${CARD_BORDER[theme]}`}>
          <div className={`rounded-[27px] p-7 backdrop-blur-xl sm:p-8 ${gold ? "bg-[#14110a]/80" : "bg-[#0a1130]/75"}`}>
            {badge && (
              <span className={`mb-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-widest ${BADGE[theme].wrap}`}>
                {gold ? (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
                    <path d="M3 18h18l-1.5-9-4.5 4-3-7-3 7-4.5-4L3 18zm0 2h18v2H3v-2z" />
                  </svg>
                ) : (
                  <span className={`h-1.5 w-1.5 rounded-full fx-blink ${BADGE[theme].dot}`} />
                )}
                {badge}
              </span>
            )}
            <h1
              className={`text-[28px] font-semibold leading-tight tracking-tight ${
                gold ? "bg-gradient-to-r from-[#fff1b8] via-[#f5c84c] to-[#d4a017] bg-clip-text text-transparent" : ""
              }`}
            >
              {title}
            </h1>
            {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-white/60">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

const INPUT_BASE =
  "w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-[15px] text-white outline-none transition placeholder:text-white/35 hover:border-white/25 focus:bg-white/[0.09] focus:ring-4";

export const inputClass = `${INPUT_BASE} focus:border-[#5fe08a]/70 focus:ring-[#5fe08a]/15 autofill:shadow-[inset_0_0_0_1000px_#121a36] autofill:[-webkit-text-fill-color:#fff] autofill:[caret-color:#fff]`;

export const goldInputClass = `${INPUT_BASE} focus:border-[#f5c84c]/80 focus:ring-[#f5c84c]/15 autofill:shadow-[inset_0_0_0_1000px_#1d180d] autofill:[-webkit-text-fill-color:#fff] autofill:[caret-color:#fff]`;

const BUTTON_BASE =
  "relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl py-3 text-[15px] font-semibold transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60";

export const buttonClass = `${BUTTON_BASE} bg-gradient-to-r from-[#2bb35a] via-[#22c55e] to-[#14b8a6] text-[#04121f] shadow-[0_10px_30px_-8px_rgba(43,179,90,0.7)]`;

export const goldButtonClass = `${BUTTON_BASE} bg-gradient-to-r from-[#b8860b] via-[#f5c84c] to-[#d4a017] text-[#1a1203] shadow-[0_10px_30px_-8px_rgba(234,179,8,0.7)]`;

export function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />;
}
