"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api, { apiErrorMessage } from "@/lib/api";
import { safeNext, setUserSession, useUserSession } from "@/lib/userAuth";
import AuthShell, { buttonClass, inputClass, Spinner } from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthShell title="Log in">{null}</AuthShell>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { user, ready } = useUserSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Already logged in → go where they were headed.
  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, next, router]);

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });
      const { token, user: u } = res.data;
      setUserSession({ _id: u._id, name: u.name, email: u.email, phone: u.phone, token });
      router.replace(next);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not log in. Please try again."));
      setLoading(false);
    }
  };

  return (
    <AuthShell badge="Welcome back" title="Log in" subtitle="Sign in with the email address you used to sign up.">
      {error && (
        <div className="mb-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">Email address</span>
          <input
            type="email"
            required
            autoFocus
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </label>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm font-medium text-white/75">
            <span>Password</span>
            <Link href="/forgot-password" className="text-xs text-white/50 hover:text-white">
              Forgot password?
            </Link>
          </div>
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading && <Spinner />}
          {loading ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-white/55">
        New to Proptally?{" "}
        <Link
          href={next === "/" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`}
          className="font-medium text-[#8ff0b0] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
