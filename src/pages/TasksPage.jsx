import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Circle, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getTasks } from "@/services/mockApi";

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetches the data and updates the loading and error states
  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getTasks();
      setTasks(data);
    } catch (err) {
      setError(
        err.code === "ECONNABORTED"
          ? "The request timed out. Please try again."
          : "Could not load tasks. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="min-h-screen bg-[#FAF8F5] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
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
              Workspace / Tasks
            </p>
            <h1 className="font-serif text-4xl text-[#292323] sm:text-5xl">
              Task <span className="italic text-[#7B1D20]">list.</span>
            </h1>
            <p className="mt-3 text-sm text-[#82756F]">
              Tasks loaded from the mock API using Axios.
              {!loading && !error && tasks.length > 0 && (
                <> {completedCount} of {tasks.length} completed.</>
              )}
            </p>
          </div>

          <Button
            onClick={loadTasks}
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
            Loading tasks...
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
              onClick={loadTasks}
              className="mt-4 bg-[#7B1D20] text-white hover:bg-[#641619]"
            >
              Try again
            </Button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && tasks.length === 0 && (
          <p className="rounded-lg border border-[#DED4CB] bg-white py-16 text-center text-[#776D68]">
            No tasks found.
          </p>
        )}

        {/* Data */}
        {!loading && !error && tasks.length > 0 && (
          <div className="space-y-3">
            {tasks.map((task) => (
              <Card key={task.id} className="border-[#DED4CB] bg-white shadow-sm">
                <CardContent className="flex items-center gap-4 p-5">
                  {task.completed ? (
                    <CheckCircle2 className="shrink-0 text-green-700" size={22} />
                  ) : (
                    <Circle className="shrink-0 text-[#C9892B]" size={22} />
                  )}

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium capitalize ${
                        task.completed ? "text-[#9A8F8A] line-through" : "text-[#292323]"
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-1 text-xs text-[#9A7770]">
                      Task #{task.id} · Assigned to employee {task.userId}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                      task.completed
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {task.completed ? "Completed" : "Pending"}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}