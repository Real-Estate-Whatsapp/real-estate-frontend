"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { clearAdminSession } from "@/lib/auth";

interface Person {
  phone: string;
  name: string;
  email: string;
  requirementCount: number;
  latestRequirementDate: string | null;
}

export default function RequirementsPage() {
  const [persons, setPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    api
      .get("/api/admin/requirements/persons")
      .then((res) => {
        if (!mounted) return;
        setPersons(res.data || []);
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
        setError(err.response?.data?.message || "Failed to load persons");
        setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Requirement Management
          </h1>
          <div className="animate-pulse bg-gray-200 h-32 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Requirement Management
            </h1>
            <p className="text-sm text-gray-500">
              Group people by phone number based on submitted requirements
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="p-4 font-semibold text-gray-700">Name</th>
                <th className="p-4 font-semibold text-gray-700">Phone</th>
                <th className="p-4 font-semibold text-gray-700">Email</th>
                <th className="p-4 font-semibold text-gray-700">Req. Count</th>
                <th className="p-4 font-semibold text-gray-700">Latest Date</th>
                <th className="p-4 font-semibold text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody>
              {persons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    No requirements found
                  </td>
                </tr>
              ) : (
                persons.map((person) => (
                  <tr
                    key={person.phone}
                    className="border-b hover:bg-gray-50 cursor-pointer group"
                    onClick={() => {
                      window.location.href = `/admin/requirements/${encodeURIComponent(person.phone)}`;
                    }}
                  >
                    <td className="p-4">
                      <span className="font-medium text-gray-900">
                        {person.name}
                      </span>
                    </td>
                    <td className="p-4 text-gray-700">{person.phone}</td>
                    <td className="p-4 text-gray-700">
                      {person.email || "-"}
                    </td>
                    <td className="p-4">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                        {person.requirementCount}
                      </span>
                    </td>
                    <td className="p-4 text-gray-700 text-sm">
                      {formatDate(person.latestRequirementDate)}
                    </td>
                    <td className="p-4">
                      <span className="text-xs text-blue-600 underline">
                        View Requirements
                      </span>
                    </td>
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