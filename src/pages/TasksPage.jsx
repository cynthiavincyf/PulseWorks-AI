import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { formatDate } from "@/lib/formatters";
import { deleteTask, getTasks } from "@/services/taskService";

const filters = ["All", "Pending", "In Progress", "Completed"];

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTasks(await getTasks());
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

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter(
      (t) =>
        (filter === "All" || t.status === filter) &&
        (!q || `${t.title} ${t.assignedEmployee}`.toLowerCase().includes(q))
    );
  }, [tasks, filter, query]);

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

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Tasks"
        title="Task"
        accent="list."
        description={
          !loading && !error && tasks.length > 0
            ? `${completedCount} of ${tasks.length} tasks completed.`
            : "All the tasks your team is working on."
        }
      >
        <Button
          onClick={loadTasks}
          disabled={loading}
          variant="outline"
          className="rounded-none border-[#DED4CB] text-[#7B1D20] hover:bg-[#F0EBE5]"
        >
          <RefreshCw size={16} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
        <Button asChild className="rounded-none bg-[#7B1D20] text-white hover:bg-[#641619]">
          <Link to="/tasks/new">
            <Plus size={16} className="mr-1" /> New task
          </Link>
        </Button>
      </PageHeader>

      {/* Search and filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9A7770]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks or employees"
            aria-label="Search tasks"
            className="h-10 rounded-none border-[#CFC2B9] bg-white pl-9"
          />
        </div>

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

      {loading && <LoadingState text="Loading tasks..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadTasks} />}

      {!loading && !error && tasks.length === 0 && (
        <EmptyState message="No tasks yet.">
          <Button asChild className="rounded-none bg-[#7B1D20] text-white hover:bg-[#641619]">
            <Link to="/tasks/new">Create your first task</Link>
          </Button>
        </EmptyState>
      )}

      {!loading && !error && tasks.length > 0 && visible.length === 0 && (
        <EmptyState message="No tasks match your search or filter." />
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="divide-y divide-[#D5CBC3] border border-[#CFC2B9] bg-[#FAF8F5]">
          {visible.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <Link to={`/tasks/${t.id}`} className="group min-w-0 flex-1">
                <p className="truncate font-serif text-xl tracking-tight transition group-hover:text-[#7B1D20]">
                  {t.title}
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#746967]">
                  <span>{t.assignedEmployee}</span>
                  <span className="flex items-center gap-1">
                    <CalendarDays size={12} /> {formatDate(t.dueDate)}
                  </span>
                </p>
              </Link>

              <div className="flex items-center gap-3">
                <PriorityBadge priority={t.priority} />
                <StatusBadge status={t.status} />
                <Link
                  to={`/tasks/${t.id}/edit`}
                  aria-label={`Edit ${t.title}`}
                  className="p-2 text-[#7B1D20] hover:bg-[#7B1D20]/10"
                >
                  <Pencil size={16} />
                </Link>
                <button
                  onClick={() => setToDelete(t)}
                  aria-label={`Delete ${t.title}`}
                  className="p-2 text-[#7B1D20] hover:bg-[#7B1D20]/10"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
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
