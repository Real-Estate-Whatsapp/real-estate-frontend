"use client";

import { getAdminSession, isAdminEmail, clearAdminSession } from "@/lib/auth";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const session = getAdminSession();

  useEffect(() => {
    if (!session || !isAdminEmail(session.email)) {
      clearAdminSession();
      router.replace("/admin/login");
    }
  }, [session, router]);

  // Render nothing while the client-side auth check resolves
  if (!session) return null;

  return <>{children}</>;
}