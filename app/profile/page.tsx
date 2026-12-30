"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api, { apiErrorMessage, isAuthError } from "@/lib/api";
import { clearUserSession, setUserSession, useUserSession } from "@/lib/userAuth";
import { formatDate } from "@/lib/format";
import { ShimmerBlock } from "@/components/admin/Shimmer";

interface Profile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  alternatePhone: string | null;
  dateOfBirth: string | null;
  gender: "male" | "female" | "other" | null;
  occupation: string | null;
  company: string | null;
  address: string | null;
  city: string | null;
  pincode: string | null;
  bio: string | null;
  createdAt: string | null;
}

type Form = Record<
  "name" | "phone" | "alternatePhone" | "dateOfBirth" | "gender" | "occupation" | "company" | "address" | "city" | "pincode" | "bio",
  string
>;

const toForm = (p: Profile): Form => ({
  name: p.name || "",
  phone: p.phone || "",
  alternatePhone: p.alternatePhone || "",
  dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : "",
  gender: p.gender || "",
  occupation: p.occupation || "",
  company: p.company || "",
  address: p.address || "",
  city: p.city || "",
  pincode: p.pincode || "",
  bio: p.bio || "",
});

const PHONE_RE = /^[6-9]\d{9}$/;

const field =
  "w-full rounded-xl border border-lx-fg/12 bg-lx-card px-4 py-3 text-[15px] text-lx-fg outline-none transition placeholder:text-lx-fg/45 hover:border-lx-fg/25 focus:border-[#d4a017] focus:ring-4 focus:ring-[#f5c84c]/15";

export default function ProfilePage() {
  const router = useRouter();
  const { user, ready } = useUserSession();

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/profile");
  }, [ready, user, router]);

  if (!ready || !user) return <div className="min-h-screen bg-lx-bg" />;
  return <ProfileEditor />;
}

function ProfileEditor() {
  const { user } = useUserSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .get<Profile>("/api/auth/me")
      .then((res) => {
        if (!alive) return;
        setProfile(res.data);
        setForm(toForm(res.data));
      })
      .catch((err) => {
        if (!alive) return;
        if (isAuthError(err)) {
          clearUserSession();
          window.location.href = "/login?next=/profile";
          return;
        }
        setLoadError(apiErrorMessage(err, "Could not load your profile"));
      });
    return () => {
      alive = false;
    };
  }, []);

  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setSaved(false);
    setForm((f) => (f ? { ...f, [k]: e.target.value } : f));
  };

  const dirty = !!(profile && form && JSON.stringify(toForm(profile)) !== JSON.stringify(form));

  const save = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (!form) return;
    setError("");
    if (!form.name.trim()) return setError("Name cannot be empty.");
    if (!PHONE_RE.test(form.phone)) return setError("Enter a valid 10-digit mobile number.");
    if (form.alternatePhone && !PHONE_RE.test(form.alternatePhone))
      return setError("Enter a valid 10-digit alternate number.");
    if (form.pincode && !/^\d{6}$/.test(form.pincode)) return setError("Enter a valid 6-digit pincode.");

    setSaving(true);
    try {
      const res = await api.patch<Profile>("/api/auth/me", form);
      setProfile(res.data);
      setForm(toForm(res.data));
      setSaved(true);
      // Keep the header name in sync.
      if (user) setUserSession({ ...user, name: res.data.name, phone: res.data.phone });
    } catch (err) {
      setError(apiErrorMessage(err, "Could not save your details"));
    } finally {
      setSaving(false);
    }
  };

  const filled = form
    ? Object.entries(form).filter(([, v]) => v.trim() !== "").length
    : 0;
  const completion = form ? Math.round((filled / Object.keys(form).length) * 100) : 0;

  return (
    <div className="min-h-screen bg-lx-bg font-sans text-lx-fg">
      <div className="pointer-events-none absolute right-0 top-16 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(245,200,76,0.16),transparent_65%)]" />

      <main className="relative mx-auto max-w-5xl px-4 pb-24 pt-12 sm:px-6">
        <Link href="/" className="text-sm text-lx-fg/50 transition hover:text-lx-gold">
          ← Back to listings
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-lx-gold">
              <span className="h-px w-10 bg-lx-gold" />
              Your profile
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              {profile ? profile.name : <ShimmerBlock dark className="h-12 w-64" />}
            </h1>
            <p className="mt-2 text-sm text-lx-fg/50">
              {profile?.email}
              {profile?.createdAt && <> · Member since {formatDate(profile.createdAt)}</>}
            </p>
          </div>

          {form && (
            <div className="w-56">
              <div className="flex justify-between text-xs">
                <span className="uppercase tracking-[0.2em] text-lx-fg/58">Profile</span>
                <span className="font-semibold text-lx-gold">{completion}% complete</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-lx-fg/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#f5c84c] to-[#d4a017] transition-all"
                  style={{ width: `${completion}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {loadError ? (
          <div className="mt-10 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-500">{loadError}</div>
        ) : !form ? (
          <div className="mt-10 space-y-4">
            {[0, 1, 2].map((i) => (
              <ShimmerBlock key={i} dark className="h-40 w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          <form onSubmit={save} className="mt-10 space-y-6">
            <Section title="Basic details" hint="How brokers and our team will know you.">
              <Field label="Full name" required>
                <input className={field} value={form.name} onChange={set("name")} autoComplete="name" required />
              </Field>
              <Field label="Email" hint="Used to log in — can't be changed here">
                <input className={`${field} cursor-not-allowed opacity-60`} value={profile?.email || ""} disabled />
              </Field>
              <Field label="Mobile number" required>
                <PhoneInput value={form.phone} onChange={set("phone")} />
              </Field>
              <Field label="Alternate number">
                <PhoneInput value={form.alternatePhone} onChange={set("alternatePhone")} />
              </Field>
              <Field label="Date of birth">
                <input type="date" className={field} value={form.dateOfBirth} onChange={set("dateOfBirth")} max={new Date().toISOString().slice(0, 10)} />
              </Field>
              <Field label="Gender">
                <select className={field} value={form.gender} onChange={set("gender")}>
                  <option value="">Prefer not to say</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </Field>
            </Section>

            <Section title="Work" hint="Optional.">
              <Field label="Occupation">
                <input className={field} value={form.occupation} onChange={set("occupation")} placeholder="e.g. Business owner" />
              </Field>
              <Field label="Company">
                <input className={field} value={form.company} onChange={set("company")} autoComplete="organization" />
              </Field>
            </Section>

            <Section title="Address" hint="Optional.">
              <Field label="Address" wide>
                <textarea className={`${field} min-h-24 resize-y`} value={form.address} onChange={set("address")} autoComplete="street-address" placeholder="House / flat, street, sector" />
              </Field>
              <Field label="City">
                <input className={field} value={form.city} onChange={set("city")} autoComplete="address-level2" placeholder="Gurugram" />
              </Field>
              <Field label="Pincode">
                <input className={field} value={form.pincode} onChange={set("pincode")} inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="122001" />
              </Field>
            </Section>

            <Section title="About you" hint="Optional. A line about what you're looking for.">
              <Field label="Bio" wide>
                <textarea className={`${field} min-h-24 resize-y`} value={form.bio} onChange={set("bio")} maxLength={500} placeholder="e.g. Looking for a 3 BHK near Golf Course Road for my family." />
                <span className="mt-1 block text-right text-xs text-lx-fg/50">{form.bio.length}/500</span>
              </Field>
            </Section>

            {/* save bar */}
            <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lx-fg/10 bg-lx-panel px-5 py-3 shadow-[0_20px_50px_-20px_var(--lx-shadow)] backdrop-blur">
              <p className="text-sm">
                {error ? (
                  <span className="text-red-500">{error}</span>
                ) : saved && !dirty ? (
                  <span className="text-emerald-600">✓ Your details are saved</span>
                ) : dirty ? (
                  <span className="text-lx-fg/60">You have unsaved changes</span>
                ) : (
                  <span className="text-lx-fg/55">All details up to date</span>
                )}
              </p>
              <div className="flex gap-2">
                {dirty && (
                  <button
                    type="button"
                    onClick={() => profile && (setForm(toForm(profile)), setError(""))}
                    className="rounded-xl px-4 py-2.5 text-sm text-lx-fg/65 ring-1 ring-lx-fg/15 transition hover:text-lx-fg"
                  >
                    Discard
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!dirty || saving}
                  className="rounded-xl bg-gradient-to-r from-[#f5c84c] to-[#d4a017] px-6 py-2.5 text-sm font-semibold text-black shadow-[0_8px_24px_-8px_rgba(245,200,76,0.7)] transition hover:brightness-110 disabled:opacity-45 disabled:shadow-none"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-lx-fg/[0.07] bg-[linear-gradient(160deg,var(--lx-card-a)_0%,var(--lx-card-b)_100%)] p-6 sm:p-8">
      <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-lx-fg/[0.07] pb-4">
        <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
        {hint && <p className="text-xs text-lx-fg/55">{hint}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  required,
  wide,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-lx-fg/75">
        <span>
          {label}
          {required && <span className="text-lx-gold"> *</span>}
        </span>
        {hint && <span className="text-[11px] font-normal text-lx-fg/50">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function PhoneInput({ value, onChange }: { value: string; onChange: (e: { target: { value: string } }) => void }) {
  return (
    <div className="flex">
      <span className="grid place-items-center rounded-l-xl border border-r-0 border-lx-fg/12 bg-lx-fg/[0.04] px-3 text-sm text-lx-fg/55">+91</span>
      <input
        className={`${field} rounded-l-none`}
        value={value}
        onChange={(e) => onChange({ target: { value: e.target.value.replace(/\D/g, "").slice(0, 10) } })}
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="98765 43210"
      />
    </div>
  );
}
