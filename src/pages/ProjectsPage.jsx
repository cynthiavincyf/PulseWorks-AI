import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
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
  UserCheck,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import ProjectForm from "@/components/projects/ProjectForm";
import { getCurrentUser, getCurrentUserId } from "@/lib/auth";
import { formatDate } from "@/lib/formatters";
import {
  createProject,
  deleteProject,
  getProjectsPage,
  updateProject,
} from "@/services/projectService";
import { getTeams } from "@/services/teamService";
import { getManagerUsers } from "@/services/userService";

const PAGE_SIZE = 6;

const STATUS_STYLE = {
  Planning: "border-[#DDD3CA] bg-[#F2ECE6] text-[#5E5450]",
  Active: "border-sky-200 bg-sky-50 text-sky-800",
  "On Hold": "border-amber-200 bg-amber-50 text-amber-800",
  Completed: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

const statusOptions = [
  ["", "All"],
  ["Planning", "Planning"],
  ["Active", "Active"],
  ["On Hold", "On Hold"],
  ["Completed", "Completed"],
];

export default function ProjectsPage() {
  const me = getCurrentUser();
  const myId = getCurrentUserId();
  const isAdmin = me?.role === "admin";
  const canManage = isAdmin || me?.role === "manager";

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({ data: [], page: 1, total: 0, totalPages: 1 });
  const [managers, setManagers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadAll = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");
    try {
      const [projRes, mgrList, teamList] = await Promise.all([
        getProjectsPage({
          search: debouncedSearch,
          status: statusFilter,
          page,
          limit: PAGE_SIZE,
        }),
        canManage ? getManagerUsers().catch(() => []) : Promise.resolve([]),
        canManage ? getTeams().catch(() => []) : Promise.resolve([]),
      ]);

      if (requestId !== latestRequest.current) return;
      if (projRes.data.length === 0 && projRes.page > 1) {
        setPage(projRes.totalPages);
        return;
      }
      setResult(projRes);
      setManagers(mgrList);
      setTeams(teamList);
    } catch (err) {
      if (requestId === latestRequest.current) setError(err.message || "Could not load projects.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, canManage]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteProject(toDelete._id);
      setToDelete(null);
      await loadAll();
    } catch (err) {
      setToDelete(null);
      setError(err.message || "Could not delete project.");
    } finally {
      setDeleting(false);
    }
  };

  const projects = result.data;
  const totalPages = result.totalPages || 1;
  const hasFilter = Boolean(debouncedSearch || statusFilter);

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Projects"
        title="Project"
        accent="portfolio."
        description={
          !loading && !error
            ? `${result.total} project${result.total === 1 ? "" : "s"} tracked across your teams.`
            : "Plan timelines, assign managers and teams, and track completion progress."
        }
      >
        <Button
          onClick={loadAll}
          disabled={loading}
          variant="outline"
          className="rounded-lg border-[#DED4CB] bg-white text-[#7B1D20] hover:bg-[#F6F2ED]"
        >
          <RefreshCw size={15} className={`mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
        {canManage && (
          <Button
            onClick={() => {
              if (showForm) {
                setShowForm(false);
                setEditing(null);
              } else {
                setEditing(null);
                setShowForm(true);
              }
            }}
            className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]"
          >
            {showForm ? (
              <>
                <X size={15} className="mr-1.5" /> Close
              </>
            ) : (
              <>
                <Plus size={15} className="mr-1.5" /> New project
              </>
            )}
          </Button>
        )}
      </PageHeader>

      {canManage && showForm && (
        <div className="mb-8">
          <ProjectForm
            key={editing?._id ?? "new"}
            mode={editing ? "edit" : "create"}
            project={editing}
            managers={managers}
            teams={teams}
            defaultManagerId={myId ?? ""}
            onSubmit={(payload) =>
              editing ? updateProject(editing._id, payload) : createProject(payload)
            }
            onDone={() => {
              setShowForm(false);
              setEditing(null);
              loadAll();
            }}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
          />
        </div>
      )}

      {/* Search and status filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-3.5 shadow-2xs">
        <div className="relative w-full sm:max-w-xs">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A7770]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="h-10 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] pl-9 text-sm text-[#292323]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {statusOptions.map(([key, label]) => (
            <button
              key={key || "all"}
              type="button"
              onClick={() => {
                setStatusFilter(key);
                setPage(1);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === key
                  ? "border-[#7B1D20] bg-[#7B1D20] text-white"
                  : "border-[#E5DDD5] bg-white text-[#5E5450] hover:border-[#7B1D20]/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingState text="Loading projects..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadAll} />}

      {!loading && !error && projects.length === 0 && (
        <EmptyState
          message={hasFilter ? "No projects match your search or status filter." : "No projects yet."}
        >
          {canManage && !hasFilter && (
            <Button
              onClick={() => setShowForm(true)}
              className="rounded-lg bg-[#7B1D20] text-white hover:bg-[#641619]"
            >
              Create first project
            </Button>
          )}
        </EmptyState>
      )}

      {!loading && !error && projects.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((p) => {
            const canEditThis =
              isAdmin ||
              (me?.role === "manager" &&
                (String(p.manager?._id ?? p.manager) === String(myId) ||
                  String(p.createdBy) === String(myId)));
            return (
              <Card
                key={p._id}
                className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/projects/${p._id}`} className="group min-w-0 flex-1">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20] transition group-hover:bg-[#7B1D20] group-hover:text-white">
                          <FolderKanban size={17} />
                        </span>
                        <h2 className="truncate font-serif text-2xl text-[#292323] group-hover:text-[#7B1D20]">
                          {p.name}
                        </h2>
                      </div>
                    </Link>

                    <span
                      className={`shrink-0 rounded-full border px-3 py-0.5 text-xs font-medium ${
                        STATUS_STYLE[p.status] ?? STATUS_STYLE.Planning
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>

                  {p.description && (
                    <p className="line-clamp-2 text-xs leading-6 text-[#746967]">{p.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#6E635F]">
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck size={13} className="text-[#7B1D20]" />
                      Manager: <strong className="font-medium text-[#292323]">{p.manager?.name ?? "Unassigned"}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={13} className="text-[#9A7770]" />
                      {formatDate(String(p.startDate).slice(0, 10))} – {formatDate(String(p.endDate).slice(0, 10))}
                    </span>
                  </div>

                  {p.teams?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {p.teams.map((t) => (
                        <span
                          key={t._id}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E5DDD5] bg-[#FAF7F4] px-2.5 py-0.5 text-[11px] font-medium text-[#443532]"
                        >
                          <Layers size={10} className="text-[#7B1D20]" /> {t.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#746967]">
                      <span>
                        Progress ({p.completedTaskCount}/{p.taskCount} tasks)
                      </span>
                      <span className="font-semibold text-[#292323]">{p.progress}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDE6DF]">
                      <div
                        className="h-full rounded-full bg-[#7B1D20] transition-all duration-700"
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#F0EAE3] pt-3">
                    <Link
                      to={`/projects/${p._id}`}
                      className="text-xs font-semibold text-[#7B1D20] hover:underline"
                    >
                      View project & tasks →
                    </Link>

                    {canEditThis && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditing(p);
                            setShowForm(true);
                          }}
                          aria-label={`Edit ${p.name}`}
                          className="rounded-lg p-2 text-[#7B1D20] hover:bg-[#7B1D20]/10"
                        >
                          <Pencil size={15} />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => setToDelete(p)}
                            aria-label={`Delete ${p.name}`}
                            className="rounded-lg p-2 text-[#7B1D20] hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DDD5] pt-6">
          <p className="text-xs text-[#746967]">
            Page {page} of {totalPages} · {result.total} project{result.total === 1 ? "" : "s"}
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
        title="Delete this project?"
        message={
          toDelete
            ? `"${toDelete.name}" will be removed. Tasks inside it will remain without a project link.`
            : ""
        }
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
