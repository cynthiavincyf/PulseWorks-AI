import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarDays, Layers, Pencil, Plus, RefreshCw, Search, Trash2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { formatDate, initialsOf } from "@/lib/formatters";
import { getCurrentUser } from "@/lib/auth";
import { deleteTask, getTasks } from "@/services/taskService";

const filters = ["All", "Pending", "In Progress", "Completed"];

export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const scope = searchParams.get("scope") === "mine" ? "mine" : "all";
  const [query, setQuery] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const setScope = (nextScope) => {
    const next = new URLSearchParams(searchParams);
    if (nextScope === "mine") next.set("scope", "mine");
    else next.delete("scope");
    setSearchParams(next, { replace: true });
  };

  const me = getCurrentUser();
  const myId = me?.id ?? me?._id;
  const isAdmin = me?.role === "admin";
  const isManager = me?.role === "manager";

  // A task is "mine" if I am one of its assignees or I created it.
  const isMine = (t) =>
    (Array.isArray(t.assignedTo) ? t.assignedTo : []).includes(myId) ||
    t.createdBy === myId;
  const canEdit = (t) => isAdmin || isMine(t);
  const canDelete = () => isAdmin;

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTasks(await getTasks());
    } catch (err) {
      setError(err.message || "Could not load tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter(
      (t) =>
        (scope === "all" || isMine(t)) &&
        (filter === "All" || t.status === filter) &&
        (!q || `${t.title} ${t.assignedName} ${t.teamName}`.toLowerCase().includes(q))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, filter, scope, query, myId]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask(toDelete.id);
      setTasks((prev) => prev.filter((t) => t.id !== toDelete.id));
      setToDelete(null);
    } catch (err) {
      setToDelete(null);
      setError(err.message || "Could not delete the task.");
    } finally {
      setDeleting(false);
    }
  };

  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const myCount = tasks.filter((t) => isMine(t)).length;

  return (
    <>
      <PageHeader
        eyebrow={scope === "mine" ? "Workspace / My Tasks" : "Workspace / Tasks"}
        title={scope === "mine" ? "My" : "Task"}
        accent={scope === "mine" ? "tasks." : "board."}
        description={
          !loading && !error && tasks.length > 0
            ? `${completedCount} of ${tasks.length} tasks completed.${
                isAdmin ? "" : " Showing tasks permitted for your role."
              }`
            : "Stay aligned on all tasks across your workspace."
        }
      >
        <Button
          onClick={loadTasks}
          disabled={loading}
          variant="outline"
          className="rounded-lg border-[#DED4CB] bg-white text-[#7B1D20] hover:bg-[#F6F2ED]"
        >
          <RefreshCw size={15} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
        {(isAdmin || isManager) && (
          <Button asChild className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]">
            <Link to="/tasks/new">
              <Plus size={16} className="mr-1.5" /> New task
            </Link>
          </Button>
        )}
      </PageHeader>

      {/* Search and filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-3.5 shadow-2xs">
        <div className="relative w-full sm:max-w-xs">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A7770]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, employees or teams..."
            aria-label="Search tasks"
            className="h-10 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] pl-9 text-sm text-[#292323]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#F4EFEA] p-1">
            {[
              ["all", `All (${tasks.length})`],
              ["mine", `Mine (${myCount})`],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setScope(value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  scope === value
                    ? "bg-[#292323] text-white shadow-2xs"
                    : "text-[#5E5450] hover:text-[#292323]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="mx-1 hidden h-6 w-px bg-[#E5DDD5] sm:block" />

          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  filter === f
                    ? "border-[#7B1D20] bg-[#7B1D20] text-white shadow-2xs"
                    : "border-[#E5DDD5] bg-white text-[#5E5450] hover:border-[#7B1D20]/40 hover:text-[#7B1D20]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && <LoadingState text="Loading tasks..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadTasks} />}

      {!loading && !error && tasks.length === 0 && (
        <EmptyState message="No tasks yet.">
          {isAdmin && (
            <Button asChild className="rounded-lg bg-[#7B1D20] text-white hover:bg-[#641619]">
              <Link to="/tasks/new">Create your first task</Link>
            </Button>
          )}
        </EmptyState>
      )}

      {!loading && !error && tasks.length > 0 && visible.length === 0 && (
        <EmptyState
          message={
            scope === "mine" && !query && filter === "All"
              ? "You have no tasks assigned to you yet."
              : "No tasks match your search or filter."
          }
        />
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="space-y-3">
          {visible.map((t) => {
            const mine = isMine(t);
            const names = t.assignedNames?.length ? t.assignedNames : [t.assignedName];
            return (
              <div
                key={t.id}
                className="group flex flex-col justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFC2B9] hover:shadow-md sm:flex-row sm:items-center"
              >
                <Link to={`/tasks/${t.id}`} className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="truncate font-serif text-xl tracking-tight text-[#292323] transition group-hover:text-[#7B1D20]">
                      {t.title}
                    </h2>
                    {t.teamName && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#7B1D20]/20 bg-[#7B1D20]/6 px-2.5 py-0.5 text-[11px] font-medium text-[#7B1D20]">
                        <Layers size={11} /> {t.teamName}
                      </span>
                    )}
                    {!isAdmin && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          mine
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#F4EFEA] text-[#7A6F6B]"
                        }`}
                      >
                        {mine ? "Your task" : "View only"}
                      </span>
                    )}
                  </div>

                  {t.description && (
                    <p className="mt-1.5 line-clamp-1 text-xs text-[#746967]">{t.description}</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#746967]">
                    <span className="inline-flex items-center gap-2">
                      <span className="flex -space-x-1.5">
                        {names.slice(0, 3).map((person, idx) => (
                          <span
                            key={`${person}-${idx}`}
                            title={person}
                            className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#7B1D20]/12 text-[9px] font-semibold text-[#7B1D20]"
                          >
                            {initialsOf(person)}
                          </span>
                        ))}
                      </span>
                      <span className="flex items-center gap-1">
                        {names.length > 1 && <Users size={12} className="text-[#9A7770]" />}
                        {t.assignedName}
                        {Array.isArray(t.assignedTo) && t.assignedTo.includes(myId) && " (you)"}
                      </span>
                    </span>

                    <span className="flex items-center gap-1.5 text-[#8A7B75]">
                      <CalendarDays size={13} /> {formatDate(t.dueDate)}
                    </span>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} />

                  {(canEdit(t) || canDelete(t)) && (
                    <div className="ml-1 flex items-center gap-1 border-l border-[#E5DDD5] pl-2.5">
                      {canEdit(t) && (
                        <Link
                          to={`/tasks/${t.id}/edit`}
                          aria-label={`Edit ${t.title}`}
                          title="Edit task"
                          className="rounded-lg p-2 text-[#7B1D20] transition hover:bg-[#7B1D20]/10"
                        >
                          <Pencil size={15} />
                        </Link>
                      )}
                      {canDelete(t) && (
                        <button
                          onClick={() => setToDelete(t)}
                          aria-label={`Delete ${t.title}`}
                          title="Delete task"
                          className="rounded-lg p-2 text-[#7B1D20] transition hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this task?"
        message={toDelete ? `"${toDelete.title}" will be removed. This cannot be undone.` : ""}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
