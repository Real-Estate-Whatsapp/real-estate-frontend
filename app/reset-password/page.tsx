"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import api, { apiErrorMessage } from "@/lib/api";
import AuthShell, { buttonClass, inputClass, Spinner } from "@/components/AuthShell";
import { ShimmerBlock } from "@/components/admin/Shimmer";

const MIN_LENGTH = 6; // matches ResetPasswordDto on the backend

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthShell title="Set a new password">
          <div className="space-y-4">
            <ShimmerBlock className="h-12 w-full rounded-xl" />
            <ShimmerBlock className="h-12 w-full rounded-xl" />
            <ShimmerBlock className="h-12 w-full rounded-xl" />
          </div>
        </AuthShell>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const token = useSearchParams().get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  if (!token) {
    return (
      <AuthShell
        title="Link not valid"
        subtitle="This reset link is missing its token. Open the link from your email again, or request a new one."
      >
        <Link href="/forgot-password" className={buttonClass}>
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell
        title="Password updated"
        subtitle="Your password has been changed. Sign in with your new password."
      >
        <div className="mb-5 grid h-12 w-12 place-items-center rounded-full bg-[#5fe08a]/15 text-xl text-[#8ff0b0]">
          ✓
        </div>
        <Link href="/login" className={buttonClass}>
          Log in
        </Link>
      </AuthShell>
    );
  }

  const tooShort = password.length > 0 && password.length < MIN_LENGTH;
  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    if (password.length < MIN_LENGTH) {
      setError(`Password must be at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", { token, newPassword: password });
      setDone(true);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not reset the password. The link may have expired."));
    } finally {
      setLoading(false);
    }
  };

  const expired = /invalid or expired/i.test(error);

  return (
    <AuthShell title="Set a new password" subtitle="Choose a password you haven't used here before.">
      {error && (
        <div className="mb-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-sm text-red-100">
          {error}
          {expired && (
            <Link href="/forgot-password" className="ml-1 font-medium underline underline-offset-2">
              Request a new link
            </Link>
          )}
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">New password</span>
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              required
              autoFocus
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClass} pr-16`}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-white/50 hover:text-white"
            >
              {show ? "Hide" : "Show"}
            </button>
          </div>
          <span className={`mt-1.5 block text-xs ${tooShort ? "text-red-300" : "text-white/45"}`}>
            At least {MIN_LENGTH} characters
          </span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">Confirm password</span>
          <input
            type={show ? "text" : "password"}
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputClass}
          />
          {mismatch && <span className="mt-1.5 block text-xs text-red-300">Passwords do not match</span>}
        </label>
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading && <Spinner />}
          {loading ? "Saving…" : "Update password"}
        </button>
      </form>
    </AuthShell>
  );
}
