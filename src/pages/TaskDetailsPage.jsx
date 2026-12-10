import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Layers, MessageSquare, Pencil, Send, Trash2, User, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { daysLeft, formatDate, initialsOf } from "@/lib/formatters";
import { getCurrentUser } from "@/lib/auth";
import { connectSocket } from "@/lib/socket";
import { addTaskComment, deleteTask, getTaskById, removeTaskImage } from "@/services/taskService";

const progressByStatus = { Pending: 12, "In Progress": 45, "In Review": 80, Completed: 100 };

export default function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.notice; // set by Create Task if the images failed to upload
  const isAdmin = getCurrentUser()?.role === "admin";
  const currentUserId = getCurrentUser()?.id ?? getCurrentUser()?._id;
  const canEditTask = (item) =>
    isAdmin ||
    (Array.isArray(item?.assignedTo) ? item.assignedTo : []).includes(currentUserId) ||
    item?.createdBy === currentUserId;

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imageToRemove, setImageToRemove] = useState(null);
  const [removingImage, setRemovingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState("");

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

    const socket = connectSocket();
    if (!socket) return;

    const onTaskComment = (payload) => {
      if (!payload || String(payload.taskId) !== String(id)) return;
      loadTask();
    };
    const onActivity = (act) => {
      if (String(act?.targetTask?._id ?? act?.targetTask) === String(id)) {
        loadTask();
      }
    };

    socket.on("task:comment", onTaskComment);
    socket.on("activity:new", onActivity);
    return () => {
      socket.off("task:comment", onTaskComment);
      socket.off("activity:new", onActivity);
    };
  }, [loadTask, id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    setPostingComment(true);
    setCommentError("");
    try {
      const updated = await addTaskComment(id, trimmed);
      setTask(updated);
      setCommentText("");
    } catch (err) {
      setCommentError(err.message || "Could not post comment.");
    } finally {
      setPostingComment(false);
    }
  };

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
        className="mb-6 inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-[#7B1D20] transition hover:bg-white hover:text-[#641619]"
      >
        <ArrowLeft size={16} />
        Back to tasks
      </Link>

      {notice && (
        <p role="alert" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
          {notice}
        </p>
      )}

      {loading && <LoadingState text="Loading task..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadTask} />}

      {!loading && task && (
        <div className="overflow-hidden rounded-2xl border border-[#E5DDD5] bg-white shadow-sm">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <p className="rounded-full bg-[#F4EFEA] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A7B75]">
                Task #{String(task.id).slice(-6)}
              </p>
              <div className="flex items-center gap-2.5">
                <PriorityBadge priority={task.priority} />
                <StatusBadge status={task.status} />
              </div>
            </div>

            <h1 className="mt-5 break-words font-serif text-4xl tracking-tight text-[#292323] sm:text-5xl">
              {task.title}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#6E635F]">{task.description}</p>
          </div>

          <div className="grid gap-px border-t border-[#E5DDD5] bg-[#E5DDD5] sm:grid-cols-2">
            <div className="flex items-center gap-4 bg-[#FAF7F4] p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#7B1D20] text-xs font-semibold text-white">
                {initialsOf(task.assignedName) || <User size={16} />}
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">Assigned to</p>
                <p className="mt-1 text-sm font-medium text-[#292323]">{task.assignedName}</p>
                {task.teamName && (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#7B1D20]/20 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#7B1D20]">
                    <Layers size={11} /> Team: {task.teamName}
                  </p>
                )}
                {task.projectName && (
                  <Link
                    to={`/projects/${task.projectId}`}
                    className="ml-1.5 mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#E5DDD5] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#443532] hover:border-[#7B1D20] hover:text-[#7B1D20]"
                  >
                    Project: {task.projectName}
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 bg-[#FAF7F4] p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20]">
                <CalendarDays size={18} />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">Due date</p>
                <p className="mt-1 text-sm font-medium text-[#292323]">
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
            <div className="border-t border-[#E5DDD5] p-6 sm:p-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                Attachments ({task.images.length})
              </p>

              {imageError && (
                <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {imageError}
                </p>
              )}

              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {task.images.map((img, i) => (
                  <li key={img.id} className="relative aspect-square overflow-hidden rounded-xl border border-[#E5DDD5] bg-[#FAF7F4]">
                    <a href={img.url} target="_blank" rel="noreferrer" className="block h-full w-full">
                      <img
                        src={img.url}
                        alt={`${task.title}, image ${i + 1}`}
                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                      />
                    </a>
                    {(isAdmin || canEditTask(task)) && (
                      <button
                        onClick={() => setImageToRemove(img)}
                        aria-label={`Delete image ${i + 1}`}
                        className="absolute right-1.5 top-1.5 rounded-full bg-black/65 p-1 text-white transition hover:bg-black/85"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-t border-[#E5DDD5] p-6 sm:p-8">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-[#746967]">
              <span>Completion progress</span>
              <span>{progressByStatus[task.status] ?? 0}%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EDE6DF]">
              <div
                className="h-full rounded-full bg-[#7B1D20] transition-all duration-700"
                style={{ width: `${progressByStatus[task.status] ?? 0}%` }}
              />
            </div>

            {canEditTask(task) ? (
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]">
                  <Link to={`/tasks/${task.id}/edit`}>
                    <Pencil size={15} className="mr-2" /> Edit task
                  </Link>
                </Button>
                {isAdmin && (
                  <Button
                    variant="outline"
                    onClick={() => setConfirmOpen(true)}
                    className="rounded-lg border-[#7B1D20]/40 text-[#7B1D20] hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 size={15} className="mr-2" /> Delete
                  </Button>
                )}
              </div>
            ) : (
              <p className="mt-6 rounded-lg bg-[#FAF7F4] px-3.5 py-2.5 text-xs text-[#746967]">
                View only — you can only update tasks permitted for your account.
              </p>
            )}
          </div>

          {/* COMMENTS & UPDATES */}
          <div className="border-t border-[#E5DDD5] bg-[#FAF7F4] p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[#7B1D20]">
              <MessageSquare size={16} />
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em]">
                Comments & updates ({task.comments?.length ?? 0})
              </p>
            </div>

            <form onSubmit={handleAddComment} className="mt-4 flex gap-2.5">
              <Input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Post an update or comment on this task..."
                aria-label="Add task comment"
                className="h-10 flex-1 rounded-lg border-[#E5DDD5] bg-white text-sm text-[#292323]"
              />
              <Button
                type="submit"
                disabled={postingComment || !commentText.trim()}
                className="h-10 rounded-lg bg-[#7B1D20] px-4 text-xs text-white hover:bg-[#641619]"
              >
                <Send size={14} className="mr-1.5" />
                {postingComment ? "Sending..." : "Post"}
              </Button>
            </form>

            {commentError && (
              <p role="alert" className="mt-2 text-xs text-red-700">
                {commentError}
              </p>
            )}

            <div className="mt-5 space-y-3">
              {(!task.comments || task.comments.length === 0) ? (
                <p className="text-xs text-[#746967]">No comments yet. Start the conversation.</p>
              ) : (
                task.comments.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-3 rounded-xl border border-[#E5DDD5] bg-white p-3.5"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7B1D20] text-[10px] font-semibold text-white">
                      {initialsOf(c.author?.name || "U")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#292323]">
                          {c.author?.name || "Team member"}
                        </span>
                        <span className="rounded-full bg-[#F4EFEA] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#746967]">
                          {c.author?.role || "member"}
                        </span>
                        <span className="ml-auto text-[11px] text-[#9A7770]">
                          {c.createdAt ? new Date(c.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-6 text-[#443532]">{c.text}</p>
                    </div>
                  </div>
                ))
              )}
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
