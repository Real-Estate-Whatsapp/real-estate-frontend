"use client";

import Link from "next/link";
import { useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import AuthShell, { buttonClass, inputClass, Spinner } from "@/components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/api/auth/forgot-password", { email: email.trim().toLowerCase() });
      setSent(true);
    } catch (err) {
      setError(
        apiErrorMessage(err, "Could not send the reset link. Please try again in a minute."),
      );
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={
          <>
            If an account exists for <span className="font-medium text-white/90">{email}</span>,
            we&apos;ve sent a link to reset your password. It expires in 30 minutes.
          </>
        }
      >
        <div className="space-y-3">
          <p className="rounded-xl bg-white/[0.06] px-4 py-3 text-sm text-white/65">
            Didn&apos;t get it? Check your spam folder, or try again.
          </p>
          <button onClick={() => setSent(false)} className={buttonClass}>
            Send again
          </button>
          <BackLink />
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Forgot password?"
      subtitle="Enter the email you sign in with and we'll send you a link to set a new password."
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">Email</span>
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
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading && <Spinner />}
          {loading ? "Sending…" : "Send reset link"}
        </button>
        <BackLink />
      </form>
    </AuthShell>
  );
}

function BackLink() {
  return (
    <p className="pt-1 text-center text-sm">
      <Link href="/login" className="text-white/55 hover:text-white">
        ← Back to log in
      </Link>
    </p>
  );
}
