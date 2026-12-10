import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { formatDate, initialsOf } from "@/lib/formatters";
import { getCurrentUser } from "@/lib/auth";
import { getProjects } from "@/services/projectService";
import { deleteTask, getTasksPage } from "@/services/taskService";

const PAGE_SIZE = 8;
const statusFilters = ["All", "Pending", "In Progress", "In Review", "Completed"];
const priorityFilters = ["All", "Low", "Medium", "High"];

export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const scope = searchParams.get("scope") === "mine" ? "mine" : "all";

  const me = getCurrentUser();
  const myId = me?.id ?? me?._id;
  const isAdmin = me?.role === "admin";
  const isManager = me?.role === "manager";

  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [projectFilter, setProjectFilter] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({ data: [], page: 1, total: 0, totalPages: 1 });
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const setScope = (nextScope) => {
    const next = new URLSearchParams(searchParams);
    if (nextScope === "mine") next.set("scope", "mine");
    else next.delete("scope");
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const isMine = (t) =>
    (Array.isArray(t.assignedTo) ? t.assignedTo : []).includes(myId) ||
    t.createdBy === myId;
  const canEdit = (t) => isAdmin || isManager || isMine(t);
  const canDelete = () => isAdmin;

  const loadTasks = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");
    try {
      const [taskRes, projList] = await Promise.all([
        getTasksPage({
          search: debouncedQuery,
          status: statusFilter === "All" ? "" : statusFilter,
          priority: priorityFilter === "All" ? "" : priorityFilter,
          projectId: projectFilter,
          assignedTo: scope === "mine" ? myId : "",
          page,
          limit: PAGE_SIZE,
        }),
        getProjects().catch(() => []),
      ]);

      if (requestId !== latestRequest.current) return;
      if (taskRes.data.length === 0 && taskRes.page > 1) {
        setPage(taskRes.totalPages);
        return;
      }
      setResult(taskRes);
      setProjects(projList);
    } catch (err) {
      if (requestId === latestRequest.current) setError(err.message || "Could not load tasks.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [debouncedQuery, statusFilter, priorityFilter, projectFilter, scope, myId, page]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask(toDelete.id);
      setToDelete(null);
      await loadTasks();
    } catch (err) {
      setToDelete(null);
      setError(err.message || "Could not delete the task.");
    } finally {
      setDeleting(false);
    }
  };

  const tasks = result.data;
  const totalPages = result.totalPages || 1;
  const hasFilter = Boolean(
    debouncedQuery || statusFilter !== "All" || priorityFilter !== "All" || projectFilter
  );

  return (
    <>
      <PageHeader
        eyebrow={scope === "mine" ? "Workspace / My Tasks" : "Workspace / Tasks"}
        title={scope === "mine" ? "My" : "Task"}
        accent={scope === "mine" ? "tasks." : "board."}
        description={
          !loading && !error
            ? `${result.total} task${result.total === 1 ? "" : "s"} found.${
                isAdmin ? "" : " Showing tasks permitted for your role."
              }`
            : "Stay aligned on tasks across your projects and teams."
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

      {/* Search, scope, status, priority, and project filters */}
      <div className="mb-6 space-y-3 rounded-xl border border-[#E5DDD5] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A7770]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search task title or description..."
              aria-label="Search tasks"
              className="h-10 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] pl-9 text-sm text-[#292323]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(isAdmin || isManager) && (
              <div className="inline-flex rounded-lg bg-[#F4EFEA] p-1">
                {[
                  ["all", "All permitted"],
                  ["mine", "Assigned to me"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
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
            )}

            <select
              value={projectFilter}
              onChange={(e) => {
                setProjectFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by project"
              className="h-9 rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 text-xs text-[#292323]"
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by priority"
              className="h-9 rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 text-xs text-[#292323]"
            >
              {priorityFilters.map((p) => (
                <option key={p} value={p}>
                  {p === "All" ? "All priorities" : `${p} priority`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#F0EAE3] pt-3">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7770]">
            Status
          </span>
          {statusFilters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setStatusFilter(f);
                setPage(1);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === f
                  ? "border-[#7B1D20] bg-[#7B1D20] text-white shadow-2xs"
                  : "border-[#E5DDD5] bg-white text-[#5E5450] hover:border-[#7B1D20]/40 hover:text-[#7B1D20]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingState text="Loading tasks..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadTasks} />}

      {!loading && !error && tasks.length === 0 && (
        <EmptyState
          message={
            hasFilter
              ? "No tasks match your search or filters."
              : "No tasks assigned yet."
          }
        >
          {(isAdmin || isManager) && !hasFilter && (
            <Button asChild className="rounded-lg bg-[#7B1D20] text-white hover:bg-[#641619]">
              <Link to="/tasks/new">Create your first task</Link>
            </Button>
          )}
        </EmptyState>
      )}

      {!loading && !error && tasks.length > 0 && (
        <div className="space-y-3">
          {tasks.map((t) => {
            const names = t.assignedNames?.length ? t.assignedNames : [t.assignedName];
            return (
              <div
                key={t.id}
                className="group flex flex-col justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFC2B9] hover:shadow-md sm:flex-row sm:items-center"
              >
                <Link to={`/tasks/${t.id}`} className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-serif text-xl tracking-tight text-[#292323] transition group-hover:text-[#7B1D20]">
                      {t.title}
                    </h2>
                    {t.projectName && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E5DDD5] bg-[#FAF7F4] px-2.5 py-0.5 text-[11px] font-medium text-[#443532]">
                        <FolderKanban size={11} className="text-[#7B1D20]" /> {t.projectName}
                      </span>
                    )}
                    {t.teamName && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#7B1D20]/20 bg-[#7B1D20]/6 px-2.5 py-0.5 text-[11px] font-medium text-[#7B1D20]">
                        <Layers size={11} /> {t.teamName}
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

                  {(canEdit(t) || canDelete()) && (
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
                      {canDelete() && (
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

      {!loading && !error && totalPages > 1 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DDD5] pt-6">
          <p className="text-xs text-[#746967]">
            Page {page} of {totalPages} · {result.total} task{result.total === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setPage((p) => p - 1)}
              disabled={page <= 1}
              className="rounded-lg border-[#DED4CB] bg-white"
            >
              <ChevronLeft size={15} className="mr-1" /> Previous
            </Button>
            <Button
              variant="outline"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= totalPages}
              className="rounded-lg border-[#DED4CB] bg-white"
            >
              Next <ChevronRight size={15} className="ml-1" />
            </Button>
          </div>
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
