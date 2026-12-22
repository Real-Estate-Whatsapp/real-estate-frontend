import Image from "next/image";

/**
 * Auth-page background: a luxury rooftop infinity pool at dusk, with
 * premium listing tags appearing on it (penthouse, sky villa, a buyer's
 * requirement and its 100% match) and a slow cinematic zoom.
 *
 * Photo source (not shown on the page; the Unsplash License does not
 * require attribution): https://unsplash.com/photos/jeXB6KMJENg
 *
 * Everything sits in a 16:9 box that covers the screen exactly like the
 * photo does, so the tags stay on the same spot at any screen size.
 */

type Tag = {
  left: number; // % of the photo
  top: number;
  kind: "sale" | "wanted";
  title: string;
  sub: string;
  match?: boolean;
  delay: number;
};

const TAGS: Tag[] = [
  // set 1
  { left: 50, top: 40, kind: "sale", title: "Penthouse · Golf Course Rd", sub: "5 BHK · ₹18 Cr", delay: 0 },
  { left: 80, top: 21, kind: "sale", title: "Sky Villa · Sector 42", sub: "Private pool · ₹24 Cr", delay: 0.7 },
  // set 2 — a requirement and the inventory that matches it
  { left: 39, top: 63, kind: "wanted", title: "Wanted · Luxury 4 BHK", sub: "Budget ₹10 – 15 Cr", delay: 6 },
  { left: 66, top: 69, kind: "sale", title: "Pool-deck Duplex · DLF Ph 5", sub: "4 BHK · ₹12.5 Cr", match: true, delay: 6.8 },
];

function ListingTag({ t }: { t: Tag }) {
  const wanted = t.kind === "wanted";
  return (
    <div className="absolute" style={{ left: `${t.left}%`, top: `${t.top}%` }}>
      <div className="fx-pin absolute bottom-0 left-0 -translate-x-1/2" style={{ animationDelay: `${t.delay}s` }}>
        <div className="w-max max-w-[240px] rounded-2xl border border-[#f5c84c]/35 bg-[#0d0b07]/75 px-4 py-2.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.18em] ${
                wanted ? "bg-sky-400/15 text-sky-300" : "bg-[#f5c84c]/15 text-[#ffd970]"
              }`}
            >
              {wanted ? "REQUIREMENT" : "FOR SALE"}
            </span>
            {t.match && (
              <span className="flex items-center gap-1 rounded-full bg-[#2bb35a] px-2 py-0.5 text-[9px] font-bold tracking-wider text-white">
                ✓ 100% MATCH
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[13px] font-semibold leading-tight text-white">{t.title}</p>
          <p className="mt-0.5 text-[12px] font-medium text-[#f5c84c]">{t.sub}</p>
        </div>
        <div className="mx-auto h-7 w-px bg-gradient-to-b from-[#f5c84c] to-[#f5c84c]/20" />
        <div className="relative mx-auto h-2.5 w-2.5 rounded-full bg-[#f5c84c] ring-2 ring-white/80">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#f5c84c] opacity-70" />
        </div>
      </div>
    </div>
  );
}

export default function CityPhotoBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0b1430]">
      {/* 16:9 box covering the viewport, same as object-fit: cover */}
      <div className="fx-kenburns absolute left-1/2 top-1/2 aspect-video w-[max(100vw,177.78vh)] -translate-x-1/2 -translate-y-1/2">
        <Image
          src="/brand/penthouse-pool.webp"
          alt=""
          fill
          priority
          sizes="max(100vw, 178vh)"
          className="object-cover"
        />
        {TAGS.map((t, i) => (
          <ListingTag key={i} t={t} />
        ))}
      </div>

      {/* deepen the left side, where the form sits; keep the pool bright */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,10,28,0.85)_0%,rgba(6,10,28,0.55)_30%,transparent_55%)] max-lg:bg-[rgba(6,10,28,0.55)]" />
      <div className="absolute inset-x-0 top-0 h-1/4 bg-[linear-gradient(to_bottom,rgba(6,10,28,0.45),transparent)]" />
    </div>
  );
}
