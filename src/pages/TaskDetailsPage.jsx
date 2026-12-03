import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Pencil, Trash2, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { daysLeft, formatDate, initialsOf } from "@/lib/formatters";
import { deleteTask, getTaskById } from "@/services/taskService";

const progressByStatus = { Pending: 12, "In Progress": 55, Completed: 100 };

export default function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadTask = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTask(await getTaskById(id));
    } catch (err) {
      setError(err.message || "Could not load this task.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTask(id);
      navigate("/tasks", { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      setError(err.message || "Could not delete this task.");
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to="/tasks"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#7B1D20] transition hover:text-[#A13A3D]"
      >
        <ArrowLeft size={16} />
        Back to tasks
      </Link>

      {loading && <LoadingState text="Loading task..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadTask} />}

      {!loading && task && (
        <div className="border border-[#CFC2B9] bg-[#FAF8F5]">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9A7770]">
                Task #{task.id}
              </p>
              <div className="flex items-center gap-3">
                <PriorityBadge priority={task.priority} />
                <StatusBadge status={task.status} />
              </div>
            </div>

            <h1 className="mt-4 break-words font-serif text-4xl tracking-tight text-[#292323] sm:text-5xl">
              {task.title}
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#746967]">{task.description}</p>
          </div>

          <div className="grid gap-px border-t border-[#CFC2B9] bg-[#CFC2B9] sm:grid-cols-2">
            <div className="flex items-center gap-4 bg-[#FAF8F5] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7B1D20] text-xs font-semibold text-white">
                {initialsOf(task.assignedEmployee) || <User size={16} />}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7770]">Assigned to</p>
                <p className="mt-1 text-sm font-medium">{task.assignedEmployee}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 bg-[#FAF8F5] p-6">
              <div className="flex h-11 w-11 items-center justify-center bg-[#7B1D20]/10 text-[#7B1D20]">
                <CalendarDays size={18} />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7770]">Due date</p>
                <p className="mt-1 text-sm font-medium">
                  {formatDate(task.dueDate)}
                  <span className="ml-2 text-xs font-normal text-[#746967]">
                    {task.status === "Completed" ? "" : daysLeft(task.dueDate)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-[#CFC2B9] p-6 sm:p-8">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#746967]">
              <span>Progress</span>
              <span>{progressByStatus[task.status] ?? 0}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-[#DED4CB]">
              <div
                className="h-full bg-[#7B1D20] transition-all duration-700"
                style={{ width: `${progressByStatus[task.status] ?? 0}%` }}
              />
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="rounded-none bg-[#7B1D20] text-white hover:bg-[#641619]">
                <Link to={`/tasks/${task.id}/edit`}>
                  <Pencil size={16} className="mr-2" /> Edit task
                </Link>
              </Button>
              <Button
                variant="outline"
                onClick={() => setConfirmOpen(true)}
                className="rounded-none border-[#7B1D20] text-[#7B1D20] hover:bg-[#7B1D20]/10"
              >
                <Trash2 size={16} className="mr-2" /> Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this task?"
        message="This action cannot be undone."
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
