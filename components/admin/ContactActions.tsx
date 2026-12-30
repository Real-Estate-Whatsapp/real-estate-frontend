import { phoneDigits } from "@/lib/format";

/** Call + WhatsApp buttons for a phone number. Clicks don't bubble to the row. */
export default function ContactActions({
  phone,
  size = "sm",
  tone = "light",
}: {
  phone?: string | null;
  size?: "sm" | "md";
  tone?: "light" | "dark";
}) {
  const digits = phoneDigits(phone);
  if (!digits) return null;

  const base =
    size === "md"
      ? "h-9 gap-2 px-3.5 text-sm"
      : "h-8 w-8 justify-center";
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const dark = tone === "dark";
  const callTone = dark
    ? "bg-lx-fg/[0.04] text-lx-gold ring-lx-gold/40 hover:bg-[#f5c84c] hover:text-black hover:ring-[#f5c84c]"
    : "bg-white text-black/70 ring-black/10 hover:bg-black hover:text-white hover:ring-black";
  const waTone = dark
    ? "bg-lx-fg/[0.04] text-emerald-500 ring-emerald-500/35 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
    : "bg-white text-emerald-600 ring-black/10 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500";

  return (
    <div className="flex items-center gap-1.5">
      <a
        href={`tel:+${digits}`}
        onClick={stop}
        title="Call"
        className={`inline-flex items-center rounded-lg ring-1 transition ${callTone} ${base}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.1 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
        {size === "md" && "Call"}
      </a>
      <a
        href={`https://wa.me/${digits}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={stop}
        title="WhatsApp"
        className={`inline-flex items-center rounded-lg ring-1 transition ${waTone} ${base}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43a9.4 9.4 0 0 1 9.43 9.44c0 5.2-4.24 9.43-9.44 9.43zm8.03-17.47A11.3 11.3 0 0 0 12.05.7C5.8.7.7 5.8.7 12.05c0 2 .52 3.95 1.52 5.67L.6 23.4l5.82-1.53a11.3 11.3 0 0 0 5.62 1.43h.01c6.25 0 11.34-5.09 11.35-11.35 0-3.03-1.18-5.88-3.32-8.02z" />
        </svg>
        {size === "md" && "WhatsApp"}
      </a>
    </div>
  );
}
