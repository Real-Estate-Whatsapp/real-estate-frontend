"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { clearAdminSession } from "@/lib/auth";

interface Requirement {
  _id: string;
  listingType: string;
  transactionType?: string;
  type?: string;
  segment?: string;
  address?: { city?: string; locality?: string; society?: string; tower?: string };
  configuration?: { bedrooms?: number; bathrooms?: number };
  area?: { superBuiltup?: number; carpet?: number; plot?: number; unit?: string };
  building?: { furnishing?: string };
  financial?: { price?: number; rent?: number };
  requirement?: { project?: string; premiumBudget?: { min?: number; max?: number } };
  sourceMeta?: { brokerName?: string; phone?: string; companyName?: string; receivedAt?: string };
  createdAt: string;
}

interface Person {
  phone: string;
  name: string;
  email: string;
  requirementCount: number;
  latestRequirementDate: string | null;
}

export default function PersonRequirementsPage({
  params,
}: {
  params: Promise<{ phone: string }>;
}) {
  const [phone, setPhone] = useState<string>("");
  const [person, setPerson] = useState<Person | null>(null);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    params.then((p) => {
      setPhone(decodeURIComponent(p.phone));
    });
  }, [params]);

  useEffect(() => {
    if (!phone) return;
    let mounted = true;
    const loadPerson = async () => {
      try {
        const [personRes, reqRes] = await Promise.all([
          api.get("/api/admin/requirements/persons"),
          api.get(`/api/admin/requirements/${encodeURIComponent(phone)}/person-requirements`),
        ]);
        if (!mounted) return;
        const persons = personRes.data || [];
        const found = persons.find((p: any) => p.phone === phone);
        setPerson(found ?? null);
        setRequirements(reqRes.data || []);
        setLoading(false);
      } catch (err: any) {
        if (!mounted) return;
        const status = err.response?.status;
        if (status === 401 || status === 403) {
          clearAdminSession();
          window.location.href = "/admin/login";
          return;
        }
        setError(err.response?.data?.message || "Failed to load requirements");
        setLoading(false);
      }
    };
    loadPerson();
    return () => { mounted = false; };
  }, [phone]);

  const formatDate = (dateStr: string | undefined): string => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatNumber = (num: any): string => {
    if (!num) return "N/A";
    return Number(num).toLocaleString("en-IN");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Requirements</h1>
          <div className="animate-pulse bg-gray-200 h-32 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Requirements</h1>
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <nav className="mb-6">
          <button
            onClick={() => (window.location.href = "/admin/requirements")}
            className="text-sm text-blue-600 underline"
          >
            ← Back to Persons
          </button>
        </nav>

        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Requirements for {person?.name || "Unknown"}</h1>
            <p className="text-sm text-gray-500">{person?.email || ""} • {person?.phone || ""}</p>
          </div>
          <div className="text-right">
            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">{requirements.length} requirement{requirements.length !== 1 ? "s" : ""}</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="p-4 font-semibold text-gray-700">Type</th>
                <th className="p-4 font-semibold text-gray-700">Transaction</th>
                <th className="p-4 font-semibold text-gray-700">Location</th>
                <th className="p-4 font-semibold text-gray-700">BHK</th>
                <th className="p-4 font-semibold text-gray-700">Area</th>
                <th className="p-4 font-semibold text-gray-700">Budget</th>
                <th className="p-4 font-semibold text-gray-700">Date</th>
                <th className="p-4 font-semibold text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody>
              {requirements.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-gray-500">No requirements found for this person</td></tr>
              ) : (
                requirements.map((req) => (
                  <tr key={req._id} className="border-b hover:bg-gray-50 cursor-pointer group" onClick={() => { window.location.href = `/admin/requirements/${encodeURIComponent(phone)}/match/${req._id}`; }}>
                    <td className="p-4"><span className="inline-block text-xs font-semibold px-2 py-1 rounded-full bg-blue-100 text-blue-800 capitalize">{req.type || "N/A"}</span></td>
                    <td className="p-4 text-gray-700 text-sm capitalize">{req.transactionType || "N/A"}</td>
                    <td className="p-4 text-gray-700 text-sm">{[req.address?.city, req.address?.locality].filter(Boolean).join(", ") || "N/A"}</td>
                    <td className="p-4 text-gray-700">{req.configuration?.bedrooms !== undefined ? `${req.configuration.bedrooms} BHK` : "N/A"}</td>
                    <td className="p-4 text-gray-700 text-sm">{req.area?.superBuiltup ? `${formatNumber(req.area.superBuiltup)} ${req.area.unit || "sqft"}` : "N/A"}</td>
                    <td className="p-4 text-gray-700 text-sm">{req.requirement?.premiumBudget ? `₹${formatNumber(req.requirement.premiumBudget.min)} - ₹${formatNumber(req.requirement.premiumBudget.max)}` : "N/A"}</td>
                    <td className="p-4 text-gray-700 text-sm">{formatDate(req.createdAt)}</td>
                    <td className="p-4"><span className="text-xs text-blue-600 underline">Find Matches</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
