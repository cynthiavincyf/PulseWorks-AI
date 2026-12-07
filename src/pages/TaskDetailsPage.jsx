import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Pencil, Trash2, User, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { daysLeft, formatDate, initialsOf } from "@/lib/formatters";
import { deleteTask, getTaskById, removeTaskImage } from "@/services/taskService";

const progressByStatus = { Pending: 12, "In Progress": 55, Completed: 100 };

export default function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.notice; // set by Create Task if the images failed to upload

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imageToRemove, setImageToRemove] = useState(null);
  const [removingImage, setRemovingImage] = useState(false);
  const [imageError, setImageError] = useState("");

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

  const handleRemoveImage = async () => {
    setRemovingImage(true);
    setImageError("");
    try {
      setTask(await removeTaskImage(id, imageToRemove.id));
      setImageToRemove(null);
    } catch (err) {
      setImageToRemove(null);
      setImageError(err.message || "Could not delete the image.");
    } finally {
      setRemovingImage(false);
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

      {notice && (
        <p role="alert" className="mb-6 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {notice}
        </p>
      )}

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
                {initialsOf(task.assignedName) || <User size={16} />}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7770]">Assigned to</p>
                <p className="mt-1 text-sm font-medium">{task.assignedName}</p>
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

          {/* IMAGES */}
          {task.images.length > 0 && (
            <div className="border-t border-[#CFC2B9] p-6 sm:p-8">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7770]">
                Images ({task.images.length})
              </p>

              {imageError && (
                <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {imageError}
                </p>
              )}

              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {task.images.map((img, i) => (
                  <li key={img.id} className="relative aspect-square overflow-hidden border border-[#DED4CB] bg-white">
                    <a href={img.url} target="_blank" rel="noreferrer" className="block h-full w-full">
                      <img
                        src={img.url}
                        alt={`${task.title}, image ${i + 1}`}
                        className="h-full w-full object-cover transition hover:scale-105"
                      />
                    </a>
                    <button
                      onClick={() => setImageToRemove(img)}
                      aria-label={`Delete image ${i + 1}`}
                      className="absolute right-1 top-1 bg-black/60 p-1 text-white hover:bg-black/80"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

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

      <ConfirmDialog
        open={Boolean(imageToRemove)}
        title="Delete this image?"
        message="The image will be removed from this task and from Cloudinary."
        loading={removingImage}
        onConfirm={handleRemoveImage}
        onCancel={() => setImageToRemove(null)}
      />
    </div>
  );
}