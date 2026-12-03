import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, RefreshCw, Mail, Building2, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getEmployees } from "@/services/mockApi";

const initialsOf = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetches the data and updates the loading and error states
  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getEmployees();
      setEmployees(data);
    } catch (err) {
      setError(
        err.code === "ECONNABORTED"
          ? "The request timed out. Please try again."
          : "Could not load employees. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#7B1D20] transition hover:text-[#A13A3D]"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        {/* Heading */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#9A7770]">
              Workspace / Team
            </p>
            <h1 className="font-serif text-4xl text-[#292323] sm:text-5xl">
              Our <span className="italic text-[#7B1D20]">team.</span>
            </h1>
            <p className="mt-3 text-sm text-[#82756F]">
              Employees loaded from the mock API using Axios.
            </p>
          </div>

          <Button
            onClick={loadEmployees}
            disabled={loading}
            variant="outline"
            className="border-[#DED4CB] text-[#7B1D20] hover:bg-[#F0EBE5]"
          >
            <RefreshCw size={16} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Loading state */}
        {loading && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 rounded-lg border border-[#DED4CB] bg-white py-16 text-[#776D68]"
          >
            <Loader2 className="animate-spin text-[#7B1D20]" size={22} />
            Loading employees...
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-6 text-center"
          >
            <p className="text-sm text-red-800">{error}</p>
            <Button
              onClick={loadEmployees}
              className="mt-4 bg-[#7B1D20] text-white hover:bg-[#641619]"
            >
              Try again
            </Button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && employees.length === 0 && (
          <p className="rounded-lg border border-[#DED4CB] bg-white py-16 text-center text-[#776D68]">
            No employees found.
          </p>
        )}

        {/* Data */}
        {!loading && !error && employees.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {employees.map((emp) => (
              <Card key={emp.id} className="border-[#DED4CB] bg-white shadow-sm">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#7B1D20] text-sm font-semibold text-white">
                      {initialsOf(emp.name)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-serif text-xl text-[#292323]">
                        {emp.name}
                      </h2>
                      <p className="text-xs text-[#9A7770]">@{emp.username}</p>
                    </div>
                  </div>

                  <ul className="space-y-2 text-sm text-[#5C514D]">
                    <li className="flex items-center gap-2">
                      <Mail size={15} className="shrink-0 text-[#7B1D20]" />
                      <span className="truncate">{emp.email}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Building2 size={15} className="shrink-0 text-[#7B1D20]" />
                      <span className="truncate">{emp.company?.name}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <MapPin size={15} className="shrink-0 text-[#7B1D20]" />
                      <span className="truncate">{emp.address?.city}</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}