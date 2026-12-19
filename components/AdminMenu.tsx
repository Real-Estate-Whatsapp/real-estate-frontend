"use client";

import { useEffect, useState } from "react";
import { isAdmin, getAdminSession, clearAdminSession, ADMIN_EMAILS } from "@/lib/auth";

export default function AdminMenu() {
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    const s = getAdminSession();
    setSession(s);
    setIsAdminUser(isAdmin());
  }, []);

  const handleLogout = () => {
    clearAdminSession();
    setIsAdminUser(false);
    setSession(null);
    window.location.href = "/";
  };

  const handleLoginClick = (e: React.MouseEvent) => {
    e.preventDefault();
    window.location.href = "/admin/login";
  };

  return (
    <div className="flex items-center gap-4 ml-6 border-l border-gray-600 pl-6 hidden md:flex">
      {!isAdminUser ? (
        <button
          onClick={handleLoginClick}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition"
        >
          Admin Login
        </button>
      ) : (
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-300">
            <span className="font-medium">{session?.email}</span>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}