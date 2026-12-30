import Image from "next/image";

/**
 * Brand logo: the "YP" mark + "YesBroker | Proptally" wordmark.
 * The wordmark is live text in the logo's colours so it stays sharp at
 * any size. `tone="dark"` is for dark backgrounds.
 */
export default function Logo({
  tone = "light",
  size = "md",
  showText = true,
}: {
  /** "auto" follows the site light/dark theme. */
  tone?: "light" | "dark" | "auto";
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}) {
  const h = { sm: 26, md: 32, lg: 40 }[size];
  const text = { sm: "text-[15px]", md: "text-[17px]", lg: "text-[22px]" }[size];
  const dark = tone === "dark";
  const auto = tone === "auto";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid place-items-center rounded-xl ${dark || auto ? "bg-white p-1.5" : ""}`}
        style={dark || auto ? undefined : { padding: 0 }}
      >
        <Image
          src="/brand/logo-mark.png"
          alt="YesBroker Proptally"
          width={Math.round(h * 1.57)}
          height={h}
          priority
          style={{ height: dark || auto ? h - 8 : h, width: "auto" }}
        />
      </span>
      {showText && (
        <span className={`flex items-center gap-2 font-semibold leading-none tracking-tight ${text}`}>
          <span className={auto ? "text-lx-ink" : dark ? "text-white" : "text-[#0b2a55]"}>YesBroker</span>
          <span className={`h-[1em] w-px ${auto ? "bg-lx-ink/30" : dark ? "bg-white/30" : "bg-[#0b2a55]/30"}`} />
          <span className="text-[#2bb35a]">Proptally</span>
        </span>
      )}
    </span>
  );
}
