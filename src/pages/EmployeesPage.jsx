import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Mail, Building2, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import { initialsOf } from "@/lib/formatters";
import { getEmployees } from "@/services/employeeService";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setEmployees(await getEmployees());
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
    <>
      <PageHeader
        eyebrow="Workspace / Team"
        title="Our"
        accent="team."
        description="Employees loaded from the mock API using Axios."
      >
        <Button
          onClick={loadEmployees}
          disabled={loading}
          variant="outline"
          className="rounded-none border-[#DED4CB] text-[#7B1D20] hover:bg-[#F0EBE5]"
        >
          <RefreshCw size={16} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </PageHeader>

      {loading && <LoadingState text="Loading employees..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadEmployees} />}
      {!loading && !error && employees.length === 0 && <EmptyState message="No employees found." />}

      {!loading && !error && employees.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {employees.map((emp) => (
            <Card key={emp.id} className="rounded-none border-[#CFC2B9] bg-white shadow-sm">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#7B1D20] text-sm font-semibold text-white">
                    {initialsOf(emp.name)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-serif text-xl text-[#292323]">{emp.name}</h2>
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
    </>
  );
}
