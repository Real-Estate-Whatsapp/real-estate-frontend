"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api, { apiErrorMessage } from "@/lib/api";
import { safeNext, setUserSession, useUserSession } from "@/lib/userAuth";
import AuthShell, { buttonClass, inputClass, Spinner } from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";

// Same rules as RegisterDto on the backend.
const PHONE_RE = /^[6-9]\d{9}$/;
const MIN_PASSWORD = 6;

export default function SignupPage() {
  return (
    <Suspense fallback={<AuthShell title="Create your account">{null}</AuthShell>}>
      <SignupForm />
    </Suspense>
  );
}

function SignupForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { user, ready } = useUserSession();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, next, router]);

  const phoneDigits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const phoneInvalid = phone.length > 0 && !PHONE_RE.test(phoneDigits);
  const passwordShort = password.length > 0 && password.length < MIN_PASSWORD;

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    if (!PHONE_RE.test(phoneDigits)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      await api.post("/api/auth/register", {
        name: name.trim(),
        email: cleanEmail,
        phone: phoneDigits,
        password,
      });
      // Register doesn't return a token, so log straight in.
      const res = await api.post("/api/auth/login", { email: cleanEmail, password });
      const { token, user: u } = res.data;
      setUserSession({ _id: u._id, name: u.name, email: u.email, phone: u.phone, token });
      router.replace(next);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not create your account. Please try again."));
      setLoading(false);
    }
  };

  const alreadyRegistered = /already registered/i.test(error);

  return (
    <AuthShell badge="Join the future" title="Create your account" subtitle="Sign up to browse verified inventory across Gurugram.">
      {error && (
        <div className="mb-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-sm text-red-100">
          {error}
          {alreadyRegistered && (
            <>
              {" "}
              <Link href="/login" className="font-medium underline underline-offset-2">
                Log in instead
              </Link>
            </>
          )}
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">Full name</span>
          <input
            required
            autoFocus
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">Mobile number</span>
          <div className="flex">
            <span className="grid place-items-center rounded-l-xl border border-r-0 border-white/15 bg-white/[0.04] px-3 text-sm text-white/60">
              +91
            </span>
            <input
              type="tel"
              required
              inputMode="numeric"
              autoComplete="tel-national"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
              className={`${inputClass} rounded-l-none`}
            />
          </div>
          {phoneInvalid && (
            <span className="mt-1.5 block text-xs text-red-300">Enter a valid 10-digit mobile number</span>
          )}
        </label>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-white/75">Password</span>
          <PasswordInput value={password} onChange={setPassword} autoComplete="new-password" />
          <span className={`mt-1.5 block text-xs ${passwordShort ? "text-red-300" : "text-white/45"}`}>
            At least {MIN_PASSWORD} characters
          </span>
        </div>
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading && <Spinner />}
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-white/55">
        Already have an account?{" "}
        <Link
          href={next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`}
          className="font-medium text-[#8ff0b0] hover:underline"
        >
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
