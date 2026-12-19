"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { setAdminSession, setAuthToken, isAdminEmail, ADMIN_EMAILS } from "@/lib/auth";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Step 1: Authenticate with email + password via real JWT login
      const res = await api.post("/api/auth/login", { email, password });
      const { token, user } = res.data;

      // Step 2: Verify the logged-in user is an authorized admin
      if (!isAdminEmail(user.email)) {
        setError("Access denied. Your email is not authorized for admin access.");
        setLoading(false);
        return;
      }

      // Step 3: Create admin session
      const adminSession = {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        token,
      };
      setAdminSession(adminSession);
      setAuthToken(token);

      router.push("/admin/requirements");
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Invalid email or password"
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-md">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold text-gray-900">Admin Login</h2>
          <p className="text-sm text-gray-500 mt-2">
            Authorized admins only: {ADMIN_EMAILS.join(", ")}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-black outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="b@terragi.in"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-black outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-black hover:bg-gray-800 text-white text-sm font-medium rounded-lg disabled:opacity-50 transition"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-sm text-center text-gray-500">
          Only {ADMIN_EMAILS.length} authorized admin accounts can access this area.
        </p>
      </div>
    </div>
  );
}