/** Pill select for the dark luxury filter bar; gold when a value is set. */
export default function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const active = value !== "";
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`cursor-pointer appearance-none rounded-full border py-2 pl-4 pr-9 text-sm outline-none transition focus:ring-4 focus:ring-[#f5c84c]/15 ${
          active
            ? "border-[#f5c84c] bg-[#f5c84c] font-semibold text-black"
            : "border-lx-fg/12 bg-lx-fg/[0.04] text-lx-fg/80 hover:border-[#f5c84c]/50"
        }`}
      >
        <option value="" className="bg-white text-black">
          {label}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-white text-black">
            {o.label}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 24 24"
        className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${active ? "text-black" : "text-lx-fg/55"}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}
