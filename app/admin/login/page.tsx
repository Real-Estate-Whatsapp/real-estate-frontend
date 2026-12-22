"use client";

import Link from "next/link";
import AuthShell, { goldButtonClass, goldInputClass, Spinner } from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api, { apiErrorMessage } from "@/lib/api";
import {
  getAdminSession,
  isAdminEmail,
  setAdminSession,
  setAuthToken,
} from "@/lib/auth";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Already signed in → straight to the dashboard.
  useEffect(() => {
    const s = getAdminSession();
    if (s && isAdminEmail(s.email)) router.replace("/admin/dashboard");
  }, [router]);

  const handleSubmit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("/api/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });
      const { token, user } = res.data;

      if (!isAdminEmail(user.email)) {
        setError("This account does not have admin access.");
        setLoading(false);
        return;
      }

      setAdminSession({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        token,
      });
      setAuthToken(token);
      router.push("/admin/dashboard");
    } catch (err) {
      setError(apiErrorMessage(err, "Invalid email or password"));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      theme="gold"
      badge="Admin"
      title="Admin Login"
      subtitle="Requirements, matches and broker contacts. Authorized Terragi accounts only."
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-white/75">Email address</span>
          <input
            type="email"
            required
            autoFocus
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@terragi.in"
            className={goldInputClass}
          />
        </label>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm font-medium text-white/75">
            <span>Password</span>
            <Link href="/forgot-password" className="text-xs text-[#f5c84c]/70 hover:text-[#ffd970]">
              Forgot password?
            </Link>
          </div>
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" gold />
        </div>
        <button type="submit" disabled={loading} className={goldButtonClass}>
          {loading && <Spinner />}
          {loading ? "Logging in…" : "Admin Login"}
        </button>
      </form>
    </AuthShell>
  );
}
