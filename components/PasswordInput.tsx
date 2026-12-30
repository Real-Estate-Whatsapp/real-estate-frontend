"use client";

import { useState } from "react";
import { goldInputClass, inputClass } from "./AuthShell";

export default function PasswordInput({
  value,
  onChange,
  autoComplete,
  autoFocus,
  gold,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
  autoFocus?: boolean;
  gold?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        required
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${gold ? goldInputClass : inputClass} pr-16`}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-white/50 hover:text-white"
      >
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}
