"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import InventoryMatchCard from "@/components/InventoryMatchCard";
import { clearAdminSession } from "@/lib/auth";

interface MatchResult {
  requirement: any;
  exactMatches: any[];
  partialMatches: any[];
}

interface CategoryConfig {
  label: string;
  color: string;
  bg: string;
}

const CATEGORY_CONFIG: Record<string, CategoryConfig> = {
  Exact: { label: "Exact Match", color: "#166534", bg: "#dcfce7" },
  Good: { label: "Good Match", color: "#15803d", bg: "#bbf7d0" },
  Partial: { label: "Partial Match", color: "#b45309", bg: "#fef3c7" },
};

export default function MatchPage({
  params,
}: {
  params: Promise<{ phone: string; id: string }>;
}) {
  const [phone, setPhone] = useState<string>("");
  const [id, setId] = useState<string>("");
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    params.then((p) => {
      setPhone(decodeURIComponent(p.phone));
      setId(decodeURIComponent(p.id));
    });
  }, [params]);

  useEffect(() => {
    if (!phone || !id) return;
    let mounted = true;
    api
      .post(`/api/admin/requirements/${id}/match`)
      .then((res) => {
        if (!mounted) return;
        setMatchResult(res.data || null);
        setLoading(false);
      })
      .catch((err: any) => {
        if (!mounted) return;
        const status = err.response?.status;
        if (status === 401 || status === 403) {
          clearAdminSession();
          window.location.href = "/admin/login";
          return;
        }
        setError(err.response?.data?.message || "Failed to load matches");
        setLoading(false);
      });
    return () => { mounted = false; };
  }, [phone, id]);

  const formatNumber = (num: any): string => {
    if (!num) return "N/A";
    return Number(num).toLocaleString("en-IN");
  };

  const getCategoryConfig = (category: string) => {
    return CATEGORY_CONFIG[category] || CATEGORY_CONFIG.Partial;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Finding Matches</h1>
          <div className="animate-pulse bg-gray-200 h-32 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Matches</h1>
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">{error}</div>
        </div>
      </div>
    );
  }

  if (!matchResult) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <nav className="mb-6">
            <button
              onClick={() => (window.location.href = `/admin/requirements/${encodeURIComponent(phone)}`)}
              className="text-sm text-blue-600 underline"
            >
              ← Back to Requirements
            </button>
          </nav>
          <div className="p-8 text-center text-gray-500">No match data available</div>
        </div>
      </div>
    );
  }

  const { requirement, exactMatches, partialMatches } = matchResult;
  const totalMatches = exactMatches.length + partialMatches.length;

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <nav className="mb-6">
          <button
            onClick={() => (window.location.href = `/admin/requirements/${encodeURIComponent(phone)}`)}
            className="text-sm text-blue-600 underline"
          >
            ← Back to Requirements
          </button>
        </nav>

        <div className="bg-white p-6 rounded-xl shadow-md mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Matching Inventory</h1>
          <p className="text-sm text-gray-500 mb-4">
            Requirement: {requirement.type || "N/A"} • {requirement.address?.city || "N/A"}, {requirement.address?.locality || "N/A"} • {requirement.configuration?.bedrooms || "N/A"} BHK
          </p>

          <div className="flex gap-2 mb-6">
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
              Exact: {exactMatches.length}
            </span>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
              Partial: {partialMatches.length}
            </span>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
              Total: {totalMatches}
            </span>
          </div>
        </div>

        {exactMatches.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-bold text-green-800 mb-3 flex items-center gap-2">
              <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs font-bold">EXACT</span>
              Exact Matches ({exactMatches.length})
            </h2>
            <div className="space-y-3">
              {exactMatches.map((inv) => (
                <InventoryMatchCard key={inv._id} inventory={inv} category="Exact" />
              ))}
            </div>
          </section>
        )}

        {partialMatches.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-yellow-800 mb-3 flex items-center gap-2">
              <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs font-bold">PARTIAL</span>
              Partial Matches ({partialMatches.length})
            </h2>
            <div className="space-y-3">
              {partialMatches.map((inv) => (
                <InventoryMatchCard key={inv._id} inventory={inv} category={inv.matchCategory} />
              ))}
            </div>
          </section>
        )}

        {totalMatches === 0 && (
          <div className="bg-white p-8 rounded-xl shadow-md text-center">
            <p className="text-gray-500">No matching inventory found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
