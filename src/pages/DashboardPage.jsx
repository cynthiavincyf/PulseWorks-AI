import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  Layers,
  ListTodo,
  Plus,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ActivityFeed from "@/components/activity/ActivityFeed";
import { ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { formatDate } from "@/lib/formatters";
import { getCurrentUser } from "@/lib/auth";
import { getDashboard } from "@/services/dashboardService";

const STATUS_KEYS = ["Pending", "In Progress", "In Review", "Completed"];

export default function DashboardPage() {
  const me = getCurrentUser();
  const role = me?.role ?? "employee";
  const isAdmin = role === "admin";
  const isManager = role === "manager";
  const firstName = me?.name?.trim()?.split(/\s+/)[0] || "there";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      setData(await getDashboard());
    } catch (err) {
      if (!silent) setError(err.message || "Could not load dashboard.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleLiveActivity = useCallback(() => {
    load({ silent: true });
  }, [load]);

  const kpis = data
    ? [
        {
          label: isAdmin ? "Total & active users" : "Active team members",
          value: isAdmin ? `${data.users.active} / ${data.users.total}` : data.users.active,
          sub: isAdmin ? "Active out of total users" : "Active in workspace",
          icon: Users,
        },
        {
          label: "Teams & projects",
          value: `${data.teams.total} · ${data.projects.total}`,
          sub: `${data.projects.active} active · ${data.projects.completed} completed`,
          icon: FolderKanban,
        },
        {
          label: "Assigned tasks",
          value: data.tasks.assigned,
          sub: `${data.tasks.total} total in scope`,
          icon: ListTodo,
        },
        {
          label: "Overdue tasks",
          value: data.tasks.overdue,
          sub: data.tasks.overdue > 0 ? "Needs attention" : "All on schedule",
          icon: AlertTriangle,
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DDD5] pb-6">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7770]">
            <span className="inline-block h-px w-4 bg-[#7B1D20]" />
            {role} Dashboard
          </p>
          <h1 className="font-serif text-4xl tracking-tight text-[#292323] sm:text-5xl">
            Good to see you,
            <span className="italic text-[#7B1D20]"> {firstName}.</span>
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#746967]">
            {isAdmin
              ? "Overview of all users, teams, project progress, and task execution."
              : isManager
                ? "Track your projects, team assignments, and task completion."
                : "Your assigned projects, teams, and task status at a glance."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline" className="rounded-lg border-[#DED4CB] bg-white text-[#7B1D20] hover:bg-[#F6F2ED]">
            <Link to="/projects">
              <FolderKanban size={15} className="mr-2" /> Projects
            </Link>
          </Button>
          {(isAdmin || isManager) && (
            <Button asChild className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]">
              <Link to="/tasks/new">
                <Plus size={16} className="mr-1.5" /> Assign task
              </Link>
            </Button>
          )}
        </div>
      </div>

      {loading && <LoadingState text="Loading dashboard..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && data && (
        <>
          {/* KPI Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map(({ label, value, sub, icon: Icon }) => (
              <Card
                key={label}
                className="group rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7B1D20]/40 hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20] transition group-hover:bg-[#7B1D20] group-hover:text-white">
                      <Icon size={19} />
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9A8882]">
                      {label}
                    </span>
                  </div>
                  <p className="mt-5 font-serif text-4xl tracking-tight text-[#292323]">{value}</p>
                  <p className="mt-1.5 text-xs text-[#746967]">{sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Task Status Summary + Project Progress */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Project Progress */}
            <section className="space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl text-[#292323]">
                  Project <span className="italic text-[#7B1D20]">progress.</span>
                </h2>
                <Link to="/projects" className="text-xs font-semibold text-[#7B1D20] hover:underline">
                  View all ({data.projects.total}) →
                </Link>
              </div>

              {data.projects.list.length === 0 ? (
                <p className="rounded-2xl border border-[#E5DDD5] bg-white p-6 text-sm text-[#746967]">
                  No projects assigned in your scope yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.projects.list.map((proj) => (
                    <Link
                      key={proj._id}
                      to={`/projects/${proj._id}`}
                      className="block rounded-2xl border border-[#E5DDD5] bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-serif text-xl text-[#292323]">{proj.name}</p>
                          <p className="mt-1 text-xs text-[#746967]">
                            Manager: {proj.manager?.name ?? "Unassigned"} · Due{" "}
                            {formatDate(String(proj.endDate).slice(0, 10))}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#F4EFEA] px-3 py-1 text-xs font-medium text-[#443532]">
                          {proj.status}
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs text-[#746967]">
                          <span>
                            {proj.completedTaskCount} / {proj.taskCount} tasks completed
                          </span>
                          <span className="font-semibold text-[#292323]">{proj.progress}%</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDE6DF]">
                          <div
                            className="h-full rounded-full bg-[#7B1D20] transition-all duration-700"
                            style={{ width: `${proj.progress}%` }}
                          />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Task Status Summary */}
            <aside className="space-y-6">
              <Card className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
                      Task status summary
                    </p>
                    <CheckCircle2 size={16} className="text-[#7B1D20]" />
                  </div>

                  <div className="space-y-3.5">
                    {STATUS_KEYS.map((status) => {
                      const count = data.tasks.byStatus[status] ?? 0;
                      const pct = data.tasks.total ? Math.round((count / data.tasks.total) * 100) : 0;
                      return (
                        <div key={status}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#292323]">{status}</span>
                            <span className="text-[#746967]">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EDE6DF]">
                            <div
                              className="h-full rounded-full bg-[#7B1D20]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs">
                <CardContent className="space-y-3 p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
                    Quick links
                  </p>
                  <div className="grid gap-2">
                    <Link to="/tasks" className="flex items-center justify-between rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] px-3.5 py-2.5 text-xs font-medium text-[#292323] hover:border-[#7B1D20]">
                      <span className="flex items-center gap-2"><ListTodo size={14} className="text-[#7B1D20]" /> Task Board</span>
                      <span>→</span>
                    </Link>
                    <Link to="/teams" className="flex items-center justify-between rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] px-3.5 py-2.5 text-xs font-medium text-[#292323] hover:border-[#7B1D20]">
                      <span className="flex items-center gap-2"><Layers size={14} className="text-[#7B1D20]" /> Teams ({data.teams.total})</span>
                      <span>→</span>
                    </Link>
                    {(isAdmin || isManager) && (
                      <Link to="/users" className="flex items-center justify-between rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] px-3.5 py-2.5 text-xs font-medium text-[#292323] hover:border-[#7B1D20]">
                        <span className="flex items-center gap-2"><Users size={14} className="text-[#7B1D20]" /> {isAdmin ? "Manage Users" : "View Employees"}</span>
                        <span>→</span>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
              <ActivityFeed limit={12} onLiveActivity={handleLiveActivity} />
            </aside>
          </div>

          {/* Recent Tasks */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-3xl text-[#292323]">
                Recent <span className="italic text-[#7B1D20]">tasks.</span>
              </h2>
              <Link to="/tasks" className="text-xs font-semibold text-[#7B1D20] hover:underline">
                Open task board →
              </Link>
            </div>

            {data.tasks.recent.length === 0 ? (
              <p className="rounded-2xl border border-[#E5DDD5] bg-white p-6 text-sm text-[#746967]">
                No tasks yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.tasks.recent.map((t) => (
                  <Link
                    key={t._id}
                    to={`/tasks/${t._id}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-xl text-[#292323]">{t.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#746967]">
                        <span>{(t.assignedTo || []).map((a) => a.name).join(", ") || "Unassigned"}</span>
                        <span className="flex items-center gap-1">
                          <CalendarDays size={12} /> {formatDate(String(t.dueDate).slice(0, 10))}
                        </span>
                        {t.project?.name && (
                          <span className="inline-flex items-center gap-1 text-[#7B1D20]">
                            <FolderKanban size={11} /> {t.project.name}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
