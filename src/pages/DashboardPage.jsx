import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ListTodo,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  CalendarDays,
  Sparkles,
  Users,
  Layers,
  Plus,
  Search,
  Check,
  ArrowUpRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { formatDate, initialsOf } from "@/lib/formatters";
import { getCurrentUser } from "@/lib/auth";
import useUsers from "@/hooks/useUsers";
import { getTasks, updateTask } from "@/services/taskService";
import { getTeams } from "@/services/teamService";

const filters = ["All", "Pending", "In Progress", "Completed"];

export default function DashboardPage() {
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [employeeQuery, setEmployeeQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [teamDrafts, setTeamDrafts] = useState({});
  const [assigningTaskId, setAssigningTaskId] = useState("");
  const [teamFeedback, setTeamFeedback] = useState("");

  const { users, loading: usersLoading, error: usersError, reload: reloadUsers } = useUsers();
  const me = getCurrentUser();
  const firstName = me?.name?.trim()?.split(/\s+/)[0] || "Admin";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [loadedTasks, loadedTeams] = await Promise.all([
        getTasks(),
        getTeams().catch(() => []),
      ]);
      setTasks(loadedTasks);
      setTeams(loadedTeams);
    } catch (err) {
      setError(err.message || "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const employees = useMemo(
    () => users.filter((u) => u.role === "employee"),
    [users]
  );

  const visibleEmployees = useMemo(() => {
    const q = employeeQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q));
  }, [employees, employeeQuery]);

  const toggleEmployee = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const count = (s) => tasks.filter((t) => t.status === s).length;
  const visibleTasks = filter === "All" ? tasks : tasks.filter((t) => t.status === filter);
  const sharedTasks = useMemo(
    () => tasks.filter((t) => Array.isArray(t.assignedTo) && t.assignedTo.length >= 2),
    [tasks]
  );

  const stats = [
    { label: "Total tasks", value: tasks.length, icon: ListTodo },
    { label: "In progress", value: count("In Progress"), icon: Loader2 },
    { label: "Pending", value: count("Pending"), icon: Clock },
    { label: "Completed", value: count("Completed"), icon: CheckCircle2 },
  ];

  const completion = tasks.length ? Math.round((count("Completed") / tasks.length) * 100) : 0;

  const employeeOverview = useMemo(() => {
    return visibleEmployees.map((emp) => {
      const empTasks = tasks.filter((t) =>
        Array.isArray(t.assignedTo) ? t.assignedTo.includes(emp._id) : t.assignedTo === emp._id
      );
      const empTeams = teams.filter((team) =>
        (team.members || []).some((m) => String(m?._id ?? m) === String(emp._id))
      );
      return {
        ...emp,
        tasks: empTasks,
        teams: empTeams,
      };
    });
  }, [visibleEmployees, tasks, teams]);

  const urgent = tasks
    .filter((t) => t.status !== "Completed" && t.priority === "High")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  const getDraft = (taskId) =>
    teamDrafts[taskId] ?? { mode: teams.length > 0 ? "existing" : "new", teamId: "", teamName: "" };

  const setDraft = (taskId, patch) => {
    setTeamDrafts((prev) => ({
      ...prev,
      [taskId]: { ...getDraft(taskId), ...patch },
    }));
  };

  const handleQuickAssignTeam = async (task) => {
    const draft = getDraft(task.id);
    setTeamFeedback("");

    if (draft.mode === "existing" && !draft.teamId) {
      setTeamFeedback("Choose an existing team or switch to 'New team'.");
      return;
    }
    if (draft.mode === "new" && draft.teamName.trim().length < 2) {
      setTeamFeedback("Team name must be at least 2 characters.");
      return;
    }

    setAssigningTaskId(task.id);
    try {
      await updateTask(task.id, {
        title: task.title,
        description: task.description,
        assignedTo: task.assignedTo,
        priority: task.priority,
        dueDate: task.dueDate,
        status: task.status,
        ...(draft.mode === "existing"
          ? { teamId: draft.teamId }
          : { teamName: draft.teamName.trim() }),
      });
      setTeamDrafts((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
      await loadData();
    } catch (err) {
      setTeamFeedback(err.message || "Could not assign team.");
    } finally {
      setAssigningTaskId("");
    }
  };

  const busy = loading || usersLoading;
  const failure = error || usersError;

  return (
    <div className="space-y-10">
      {/* Heading */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DDD5] pb-6">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A7770]">
            <span className="inline-block h-px w-4 bg-[#7B1D20]" />
            Admin Dashboard
          </p>
          <h1 className="font-serif text-4xl tracking-tight text-[#292323] sm:text-5xl">
            Good to see you,
            <span className="italic text-[#7B1D20]"> {firstName}.</span>
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#746967]">
            Monitor team workload, assign tasks to employees, and group shared assignments into teams.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" className="rounded-lg border-[#DED4CB] bg-white text-[#7B1D20] hover:bg-[#F6F2ED]">
            <Link to="/teams">
              <Layers size={15} className="mr-2" /> Manage teams
            </Link>
          </Button>
          <Button asChild className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]">
            <Link to="/tasks/new">
              <Plus size={16} className="mr-1.5" /> Assign task
            </Link>
          </Button>
        </div>
      </div>

      {busy && <LoadingState text="Loading admin dashboard..." />}
      {!busy && failure && (
        <ErrorState
          message={failure}
          onRetry={() => {
            if (error) loadData();
            if (usersError) reloadUsers();
          }}
        />
      )}

      {!busy && !failure && (
        <>
          {/* Stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map(({ label, value, icon: Icon }) => (
              <Card
                key={label}
                className="group rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-[#7B1D20]/40 hover:shadow-md"
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20] transition group-hover:bg-[#7B1D20] group-hover:text-white">
                      <Icon size={19} />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-[#9A8882]">{label}</span>
                  </div>
                  <p className="mt-5 font-serif text-4xl tracking-tight text-[#292323] sm:text-5xl">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* All Employees + Assign Tasks / Shared Team */}
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">Directory</p>
                <h2 className="mt-1 font-serif text-3xl tracking-tight text-[#292323]">
                  All <span className="italic text-[#7B1D20]">employees.</span>
                </h2>
                <p className="mt-1 text-xs text-[#746967]">
                  Select one employee to assign a task, or select 2+ employees to assign a shared task and team.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A7770]" />
                  <Input
                    value={employeeQuery}
                    onChange={(e) => setEmployeeQuery(e.target.value)}
                    placeholder="Search employees..."
                    aria-label="Search employees"
                    className="h-10 rounded-lg border-[#E5DDD5] bg-white pl-9 text-sm text-[#292323]"
                  />
                </div>
                {selectedIds.length > 0 && (
                  <Button asChild className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]">
                    <Link to={`/tasks/new?assignees=${selectedIds.join(",")}`}>
                      <Plus size={15} className="mr-1.5" />
                      {selectedIds.length >= 2
                        ? `Assign shared task & team (${selectedIds.length})`
                        : "Assign task (1 selected)"}
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {employeeOverview.length === 0 && (
                <div className="rounded-2xl border border-[#E5DDD5] bg-white p-6 text-sm text-[#746967] sm:col-span-2 lg:col-span-3">
                  No employees found.{" "}
                  <Link to="/users/new" className="font-medium text-[#7B1D20] underline">
                    Create an employee account
                  </Link>
                  .
                </div>
              )}

              {employeeOverview.map((emp) => {
                const checked = selectedIds.includes(emp._id);
                return (
                  <Card
                    key={emp._id}
                    className={`rounded-2xl border shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                      checked
                        ? "border-[#7B1D20] bg-[#FDF9F6] ring-2 ring-[#7B1D20]/15"
                        : "border-[#E5DDD5] bg-white hover:border-[#CFC2B9]"
                    }`}
                  >
                    <CardContent className="space-y-4 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {emp.profileImage?.url ? (
                            <img
                              src={emp.profileImage.url}
                              alt={`${emp.name}'s profile`}
                              className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-[#F4EFEA]"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#7B1D20] text-xs font-semibold text-white">
                              {initialsOf(emp.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-serif text-xl text-[#292323]">{emp.name}</p>
                            <p className="truncate text-xs text-[#746967]">{emp.email}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleEmployee(emp._id)}
                          aria-pressed={checked}
                          aria-label={`Select ${emp.name}`}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${
                            checked
                              ? "border-[#7B1D20] bg-[#7B1D20] text-white"
                              : "border-[#D5CBC3] bg-[#FAF7F4] text-transparent hover:border-[#7B1D20]"
                          }`}
                        >
                          <Check size={14} />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#746967]">
                        <span className="rounded-full bg-[#F4EFEA] px-2.5 py-0.5 font-medium text-[#443532]">
                          {emp.tasks.length} {emp.tasks.length === 1 ? "task" : "tasks"}
                        </span>
                        {emp.teams.map((team) => (
                          <span
                            key={team._id}
                            className="inline-flex items-center gap-1 rounded-full bg-[#7B1D20]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#7B1D20]"
                          >
                            <Layers size={10} /> {team.name}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center justify-between border-t border-[#F0EAE3] pt-3">
                        <span className="truncate text-xs text-[#8A7B75]">
                          {emp.tasks[0] ? `Latest: ${emp.tasks[0].title}` : "No tasks assigned yet"}
                        </span>
                        <Link
                          to={`/tasks/new?assignee=${emp._id}`}
                          className="ml-2 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#7B1D20] transition hover:text-[#581215]"
                        >
                          Assign <ArrowUpRight size={13} />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* Shared Tasks & Team Assignment */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">Collaboration</p>
                <h2 className="mt-1 font-serif text-3xl tracking-tight text-[#292323]">
                  Shared tasks & <span className="italic text-[#7B1D20]">teams.</span>
                </h2>
                <p className="mt-1 text-xs text-[#746967]">
                  When two or more employees share a task, you can assign them to the same team right here.
                </p>
              </div>
              <Link to="/teams" className="text-sm font-medium text-[#7B1D20] hover:underline">
                View all teams ({teams.length}) →
              </Link>
            </div>

            {teamFeedback && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {teamFeedback}
              </p>
            )}

            <div className="space-y-3">
              {sharedTasks.length === 0 && (
                <p className="rounded-2xl border border-[#E5DDD5] bg-white p-6 text-sm text-[#746967]">
                  No shared tasks yet. Select 2 or more employees above to assign a shared task and team.
                </p>
              )}

              {sharedTasks.map((t) => {
                const draft = getDraft(t.id);
                const busyThis = assigningTaskId === t.id;
                return (
                  <div
                    key={t.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[#E5DDD5] bg-white p-5 shadow-2xs transition hover:shadow-sm lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link to={`/tasks/${t.id}`} className="font-serif text-xl tracking-tight text-[#292323] hover:text-[#7B1D20]">
                          {t.title}
                        </Link>
                        <PriorityBadge priority={t.priority} />
                        <StatusBadge status={t.status} />
                      </div>
                      <p className="flex flex-wrap items-center gap-2 text-xs text-[#746967]">
                        <span className="inline-flex items-center gap-1">
                          <Users size={12} /> {t.assignedName}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} /> {formatDate(t.dueDate)}
                        </span>
                      </p>
                    </div>

                    {t.teamName ? (
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7B1D20]/25 bg-[#7B1D20]/8 px-3.5 py-1.5 text-xs font-medium text-[#7B1D20]">
                          <Layers size={13} /> Team: {t.teamName}
                        </span>
                        <Link to={`/tasks/${t.id}/edit`} className="text-xs font-semibold text-[#7B1D20] hover:underline">
                          Change
                        </Link>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {teams.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft(t.id, { mode: draft.mode === "existing" ? "new" : "existing" })
                            }
                            className="rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 py-2 text-xs font-medium text-[#443532] transition hover:border-[#7B1D20]"
                          >
                            {draft.mode === "existing" ? "+ New team" : "Use existing"}
                          </button>
                        )}

                        {draft.mode === "existing" && teams.length > 0 ? (
                          <select
                            value={draft.teamId}
                            onChange={(e) => setDraft(t.id, { teamId: e.target.value })}
                            aria-label={`Select team for ${t.title}`}
                            className="h-9 rounded-lg border border-[#E5DDD5] bg-white px-3 text-xs text-[#292323]"
                          >
                            <option value="">Choose team...</option>
                            {teams.map((team) => (
                              <option key={team._id} value={team._id}>
                                {team.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            value={draft.teamName}
                            onChange={(e) => setDraft(t.id, { mode: "new", teamName: e.target.value })}
                            placeholder="New team name"
                            aria-label={`New team name for ${t.title}`}
                            className="h-9 w-44 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] text-xs text-[#292323]"
                          />
                        )}

                        <Button
                          type="button"
                          disabled={busyThis}
                          onClick={() => handleQuickAssignTeam(t)}
                          className="h-9 rounded-lg bg-[#7B1D20] px-3.5 text-xs text-white hover:bg-[#641619]"
                        >
                          {busyThis ? "Saving..." : "Assign team"}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Task list */}
            <section className="lg:col-span-2">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="font-serif text-3xl tracking-tight text-[#292323]">
                  All <span className="italic text-[#7B1D20]">tasks.</span>
                </h2>

                <div className="flex flex-wrap gap-1.5">
                  {filters.map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        filter === f
                          ? "border-[#7B1D20] bg-[#7B1D20] text-white shadow-2xs"
                          : "border-[#E5DDD5] bg-white text-[#443532] hover:border-[#7B1D20]/40"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {visibleTasks.length === 0 && (
                  <p className="rounded-2xl border border-[#E5DDD5] bg-white p-6 text-sm text-[#746967]">
                    No tasks in this view.
                  </p>
                )}

                {visibleTasks.map((t) => (
                  <Link
                    key={t.id}
                    to={`/tasks/${t.id}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-4.5 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#CFC2B9] hover:shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-xl tracking-tight text-[#292323]">{t.title}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#746967]">
                        <span>{t.assignedName}</span>
                        <span className="flex items-center gap-1">
                          <CalendarDays size={12} /> {formatDate(t.dueDate)}
                        </span>
                        {t.teamName && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#7B1D20]">
                            <Layers size={11} /> {t.teamName}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                ))}
              </div>

              <Link
                to="/tasks"
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[#7B1D20] hover:underline"
              >
                Open full task manager →
              </Link>
            </section>

            {/* Right column */}
            <aside className="space-y-6">
              <Card className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs">
                <CardContent className="p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">Overall progress</p>
                  <p className="mt-3 font-serif text-5xl tracking-tight text-[#292323]">{completion}%</p>
                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EDE6DF]">
                    <div
                      className="h-full rounded-full bg-[#7B1D20] transition-all duration-700"
                      style={{ width: `${completion}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-[#746967]">
                    {count("Completed")} of {tasks.length} tasks completed
                  </p>
                </CardContent>
              </Card>

              <Card className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">Active teams</p>
                    <Link to="/teams" className="text-xs font-medium text-[#7B1D20] hover:underline">
                      Manage
                    </Link>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    {teams.length === 0 && (
                      <p className="text-xs text-[#746967]">
                        No teams yet. Assign a task to 2+ employees to group them into a team.
                      </p>
                    )}
                    {teams.map((team) => (
                      <div key={team._id} className="border-b border-[#F0EAE3] pb-3 last:border-b-0 last:pb-0">
                        <div className="flex items-center justify-between text-sm font-medium text-[#292323]">
                          <span>{team.name}</span>
                          <span className="rounded-full bg-[#F4EFEA] px-2 py-0.5 text-[11px] text-[#746967]">
                            {team.members?.length ?? 0} members
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-[#746967]">
                          {(team.members || []).map((m) => m.name).join(", ")}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="rounded-2xl bg-gradient-to-br from-[#292323] to-[#3B2628] p-6 text-[#F0EBE5] shadow-md">
                <div className="flex items-center gap-2 text-[#E8C8B9]">
                  <Sparkles size={15} />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">Priority Radar</span>
                </div>
                <p className="mt-3.5 flex gap-2.5 font-serif text-xl leading-snug tracking-tight">
                  <AlertCircle size={19} className="mt-1 shrink-0 text-[#E8C8B9]" />
                  {urgent
                    ? `${urgent.title} is high priority and due ${formatDate(urgent.dueDate)}.`
                    : "No urgent high-priority tasks right now."}
                </p>
                <p className="mt-2.5 text-xs leading-5 text-[#C5B8B0]">
                  Tracking deadlines across all assigned tasks
                </p>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
