import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ListTodo,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  CalendarDays,
  Sparkles,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { formatDate, initialsOf } from "@/lib/formatters";
import { getEmployees, getTasks } from "@/services/taskService";

const filters = ["All", "Pending", "In Progress", "Completed"];

// First name of the logged-in user (saved in the browser at login)
const getFirstName = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return (user.name || "").split(" ")[0];
  } catch {
    return "";
  }
};

export default function DashboardPage() {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [taskList, people] = await Promise.all([
        getTasks(),
        getEmployees().catch(() => []), // the dashboard still works if this fails
      ]);
      setTasks(taskList);
      setEmployees(people);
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
    loadData();
  }, [loadData]);

  const count = (s) => tasks.filter((t) => t.status === s).length;
  const visible = filter === "All" ? tasks : tasks.filter((t) => t.status === filter);

  const stats = [
    { label: "Total tasks", value: tasks.length, icon: ListTodo },
    { label: "In progress", value: count("In Progress"), icon: Loader2 },
    { label: "Pending", value: count("Pending"), icon: Clock },
    { label: "Completed", value: count("Completed"), icon: CheckCircle2 },
  ];

  const completion = tasks.length ? Math.round((count("Completed") / tasks.length) * 100) : 0;

  // Tasks per employee (matched by user ID), busiest first, top 6
  const workload = employees
    .map((e) => ({
      id: e.id,
      name: e.name,
      n: tasks.filter((t) => t.assignedEmployeeId === e.id).length,
    }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 6);
  const maxWorkload = Math.max(...workload.map((w) => w.n), 1);

  // The most urgent open high-priority task
  const urgent = tasks
    .filter((t) => t.status !== "Completed" && t.priority === "High")
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))[0];

  const firstName = getFirstName();

  return (
    <div className="space-y-10">
      {/* Heading */}
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-[#7B1D20]">Overview</p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight sm:text-6xl">
          Good to see you,
          <span className="italic text-[#7B1D20]"> {firstName || "there"}.</span>
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-[#746967]">
          Here is where your team's work stands today.
        </p>
      </div>

      {loading && <LoadingState text="Loading dashboard..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadData} />}

      {!loading && !error && (
        <>
          {/* Stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map(({ label, value, icon: Icon }) => (
              <Card
                key={label}
                className="group rounded-none border-[#CFC2B9] bg-[#FAF8F5] shadow-none transition hover:-translate-y-1 hover:border-[#7B1D20]"
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center bg-[#7B1D20]/10 text-[#7B1D20] transition group-hover:bg-[#7B1D20] group-hover:text-white">
                      <Icon size={20} />
                    </div>
                    <span className="text-[10px] uppercase tracking-widest text-[#9A8882]">{label}</span>
                  </div>
                  <p className="mt-6 font-serif text-5xl tracking-tight">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Task list */}
            <section className="lg:col-span-2">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="font-serif text-3xl tracking-tight">
                  Your <span className="italic text-[#7B1D20]">tasks.</span>
                </h2>

                <div className="flex flex-wrap gap-2">
                  {filters.map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`border px-3 py-2 text-xs transition ${
                        filter === f
                          ? "border-[#7B1D20] bg-[#7B1D20] text-white"
                          : "border-[#CFC2B9] bg-white text-[#443532] hover:border-[#7B1D20]"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 divide-y divide-[#D5CBC3] border border-[#CFC2B9] bg-[#FAF8F5]">
                {visible.length === 0 && (
                  <p className="p-6 text-sm text-[#746967]">No tasks in this view.</p>
                )}

                {visible.map((t) => (
                  <Link
                    key={t.id}
                    to={`/tasks/${t.id}`}
                    className="flex flex-wrap items-center justify-between gap-4 p-5 transition hover:bg-[#F0EBE5]"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-xl tracking-tight">{t.title}</p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#746967]">
                        <span>{t.assignedEmployee}</span>
                        <span className="flex items-center gap-1">
                          <CalendarDays size={12} /> {formatDate(t.dueDate)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                ))}
              </div>

              <Link
                to="/tasks"
                className="mt-4 inline-block text-sm font-medium text-[#7B1D20] hover:text-[#A13A3D]"
              >
                View all tasks →
              </Link>
            </section>

            {/* Right column */}
            <aside className="space-y-8">
              <Card className="rounded-none border-[#CFC2B9] bg-[#FAF8F5] shadow-none">
                <CardContent className="p-6">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#7B1D20]">Overall progress</p>
                  <p className="mt-4 font-serif text-5xl tracking-tight">{completion}%</p>
                  <div className="mt-4 h-1.5 w-full bg-[#DED4CB]">
                    <div
                      className="h-full bg-[#7B1D20] transition-all duration-700"
                      style={{ width: `${completion}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-[#746967]">
                    {count("Completed")} of {tasks.length} tasks completed
                  </p>
                </CardContent>
              </Card>

              <Card className="rounded-none border-[#CFC2B9] bg-[#FAF8F5] shadow-none">
                <CardContent className="p-6">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#7B1D20]">Team workload</p>

                  {workload.length === 0 && (
                    <p className="mt-5 text-sm text-[#746967]">No team members to show yet.</p>
                  )}

                  <div className="mt-5 space-y-5">
                    {workload.map(({ id, name, n }) => (
                      <div key={id}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7B1D20]/10 text-[10px] font-semibold text-[#7B1D20]">
                              {initialsOf(name)}
                            </span>
                            <span className="truncate">{name}</span>
                          </span>
                          <span className="shrink-0 text-[#746967]">
                            {n} {n === 1 ? "task" : "tasks"}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full bg-[#DED4CB]">
                          <div className="h-full bg-[#7B1D20]" style={{ width: `${(n / maxWorkload) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="bg-[#292323] p-6 text-[#F0EBE5]">
                <div className="flex items-center gap-2 text-[#D99AA8]">
                  <Sparkles size={16} />
                  <span className="text-[10px] uppercase tracking-[0.2em]">Pulse AI</span>
                </div>
                <p className="mt-4 flex gap-2 font-serif text-xl leading-snug tracking-tight">
                  <AlertCircle size={20} className="mt-1 shrink-0 text-[#D99AA8]" />
                  {urgent
                    ? `${urgent.title} is high priority and due ${formatDate(urgent.dueDate)}.`
                    : "No urgent high-priority tasks right now."}
                </p>
                <p className="mt-3 text-xs leading-6 text-[#C5B8B0]">
                  Concept preview · AI functionality requires backend integration
                </p>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}