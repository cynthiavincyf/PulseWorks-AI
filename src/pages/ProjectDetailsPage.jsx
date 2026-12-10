import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Layers, Plus, Trash2, UserCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/formatters";
import { deleteProject, getProjectById } from "@/services/projectService";

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = getCurrentUser();
  const isAdmin = me?.role === "admin";
  const canCreateTasks = isAdmin || me?.role === "manager";

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProject(await getProjectById(id));
    } catch (err) {
      setError(err.message || "Could not load project.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteProject(id);
      navigate("/projects", { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      setError(err.message || "Could not delete project.");
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        to="/projects"
        className="mb-6 inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-[#7B1D20] hover:bg-white"
      >
        <ArrowLeft size={16} /> Back to projects
      </Link>

      {loading && <LoadingState text="Loading project..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && project && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-[#E5DDD5] bg-white shadow-sm">
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <span className="rounded-full bg-[#F4EFEA] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A7B75]">
                  {project.status}
                </span>
                <div className="flex items-center gap-2">
                  {canCreateTasks && (
                    <Button asChild className="h-9 rounded-lg bg-[#7B1D20] px-4 text-xs text-white hover:bg-[#641619]">
                      <Link to={`/tasks/new?projectId=${project._id}`}>
                        <Plus size={14} className="mr-1.5" /> Add task
                      </Link>
                    </Button>
                  )}
                  {isAdmin && (
                    <Button
                      variant="outline"
                      onClick={() => setConfirmOpen(true)}
                      className="h-9 rounded-lg border-[#7B1D20]/40 px-3 text-xs text-[#7B1D20] hover:bg-red-50"
                    >
                      <Trash2 size={14} className="mr-1.5" /> Delete
                    </Button>
                  )}
                </div>
              </div>

              <h1 className="mt-4 font-serif text-4xl text-[#292323] sm:text-5xl">{project.name}</h1>
              {project.description && (
                <p className="mt-4 max-w-3xl text-sm leading-7 text-[#6E635F]">{project.description}</p>
              )}
            </div>

            <div className="grid gap-px border-t border-[#E5DDD5] bg-[#E5DDD5] sm:grid-cols-3">
              <div className="bg-[#FAF7F4] p-5">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                  <UserCheck size={12} /> Project manager
                </p>
                <p className="mt-1.5 text-sm font-semibold text-[#292323]">
                  {project.manager?.name ?? "Unassigned"}
                </p>
                <p className="text-xs text-[#746967]">{project.manager?.email}</p>
              </div>

              <div className="bg-[#FAF7F4] p-5">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                  <CalendarDays size={12} /> Timeline
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#292323]">
                  {formatDate(String(project.startDate).slice(0, 10))} –{" "}
                  {formatDate(String(project.endDate).slice(0, 10))}
                </p>
              </div>

              <div className="bg-[#FAF7F4] p-5">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                  <Layers size={12} /> Teams ({project.teams?.length ?? 0})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {project.teams?.length ? (
                    project.teams.map((t) => (
                      <span
                        key={t._id}
                        className="rounded-full border border-[#E5DDD5] bg-white px-2.5 py-0.5 text-xs font-medium text-[#292323]"
                      >
                        {t.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#746967]">None assigned</span>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-[#E5DDD5] p-6 sm:p-8">
              <div className="flex items-center justify-between text-xs font-medium text-[#746967]">
                <span>
                  Project progress ({project.completedTaskCount} of {project.taskCount} tasks completed)
                </span>
                <span className="font-semibold text-[#292323]">{project.progress}%</span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EDE6DF]">
                <div
                  className="h-full rounded-full bg-[#7B1D20] transition-all duration-700"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Linked tasks */}
          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-[#292323]">
              Project <span className="italic text-[#7B1D20]">tasks.</span>
            </h2>
            {!project.tasks || project.tasks.length === 0 ? (
              <p className="rounded-2xl border border-[#E5DDD5] bg-white p-6 text-sm text-[#746967]">
                No tasks linked to this project yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {project.tasks.map((t) => (
                  <Link
                    key={t._id}
                    to={`/tasks/${t._id}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-xl text-[#292323]">{t.title}</p>
                      <p className="mt-1 text-xs text-[#746967]">
                        {(t.assignedTo || []).map((a) => a.name).join(", ") || "Unassigned"} · Due{" "}
                        {formatDate(String(t.dueDate).slice(0, 10))}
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
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this project?"
        message="This removes the project record. Existing tasks will stay in the task board."
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
