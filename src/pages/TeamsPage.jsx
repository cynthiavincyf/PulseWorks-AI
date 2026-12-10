import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Check,
  Crown,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PageHeader from "@/components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import PriorityBadge from "@/components/tasks/PriorityBadge";
import StatusBadge from "@/components/tasks/StatusBadge";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, initialsOf } from "@/lib/formatters";
import useUsers from "@/hooks/useUsers";
import { getTasks } from "@/services/taskService";
import {
  addTeamMember,
  createTeam,
  deleteTeam,
  getTeams,
  removeTeamMember,
  updateTeam,
} from "@/services/teamService";

export default function TeamsPage() {
  const me = getCurrentUser();
  const myId = me?.id ?? me?._id;
  const isAdmin = me?.role === "admin";
  const canManageTeams = isAdmin || me?.role === "manager";

  const [teams, setTeams] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { users } = useUsers(canManageTeams);

  const [showForm, setShowForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [leaderId, setLeaderId] = useState("");
  const [memberIds, setMemberIds] = useState([]);
  const [selectedTaskIds, setSelectedTaskIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [memberPick, setMemberPick] = useState({});
  const [memberActionError, setMemberActionError] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const assignableUsers = useMemo(
    () => users.filter((u) => u.isActive !== false && (u.role === "employee" || u.role === "manager")),
    [users]
  );
  const sharedTasks = useMemo(
    () => tasks.filter((t) => Array.isArray(t.assignedTo) && t.assignedTo.length >= 2),
    [tasks]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [loadedTeams, loadedTasks] = await Promise.all([
        getTeams(search.trim()),
        canManageTeams ? getTasks().catch(() => []) : Promise.resolve([]),
      ]);
      setTeams(loadedTeams);
      setTasks(loadedTasks);
    } catch (err) {
      setError(err.message || "Could not load teams.");
    } finally {
      setLoading(false);
    }
  }, [canManageTeams, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadAll]);

  const resetForm = () => {
    setShowForm(false);
    setEditingTeam(null);
    setName("");
    setDescription("");
    setLeaderId("");
    setMemberIds([]);
    setSelectedTaskIds([]);
    setFormError("");
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (team) => {
    setEditingTeam(team);
    setName(team.name || "");
    setDescription(team.description || "");
    setLeaderId(team.leader?._id ?? team.leader ?? "");
    setMemberIds((team.members || []).map((m) => String(m?._id ?? m)));
    setSelectedTaskIds((team.tasks || []).map((t) => String(t._id ?? t.id)));
    setFormError("");
    setShowForm(true);
  };

  const toggleMember = (id) => {
    setMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSharedTask = (task) => {
    const tid = task.id;
    setSelectedTaskIds((prev) => {
      const exists = prev.includes(tid);
      const next = exists ? prev.filter((item) => item !== tid) : [...prev, tid];
      if (!exists) {
        setMemberIds((curr) => [...new Set([...curr, ...(task.assignedTo || [])])]);
      }
      return next;
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    if (name.trim().length < 2) {
      setFormError("Team name must be at least 2 characters.");
      return;
    }
    if (memberIds.length === 0 && !leaderId && selectedTaskIds.length === 0) {
      setFormError("Select at least one team member or assign a team leader.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        leaderId: leaderId || null,
        memberIds,
        taskIds: selectedTaskIds,
      };
      if (editingTeam) {
        await updateTeam(editingTeam._id, payload);
      } else {
        await createTeam(payload);
      }
      resetForm();
      await loadAll();
    } catch (err) {
      setFormError(err.message || "Could not save the team.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (teamId) => {
    const userId = memberPick[teamId];
    if (!userId) return;
    setMemberActionError("");
    try {
      await addTeamMember(teamId, userId);
      setMemberPick((prev) => ({ ...prev, [teamId]: "" }));
      await loadAll();
    } catch (err) {
      setMemberActionError(err.message || "Could not add team member.");
    }
  };

  const handleRemoveMember = async (teamId, userId) => {
    setMemberActionError("");
    try {
      await removeTeamMember(teamId, userId);
      await loadAll();
    } catch (err) {
      setMemberActionError(err.message || "Could not remove team member.");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTeam(toDelete._id);
      setToDelete(null);
      await loadAll();
    } catch (err) {
      setToDelete(null);
      setError(err.message || "Could not delete the team.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Teams"
        title="Team"
        accent="directory."
        description={
          canManageTeams
            ? "Create teams, assign team leaders, and manage team members without duplicates."
            : "Teams you lead or collaborate in across projects."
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
        {canManageTeams && (
          <Button
            onClick={() => (showForm ? resetForm() : openCreate())}
            className="rounded-lg bg-[#7B1D20] text-white shadow-xs hover:bg-[#641619]"
          >
            {showForm ? (
              <>
                <X size={15} className="mr-1.5" /> Close
              </>
            ) : (
              <>
                <Plus size={15} className="mr-1.5" /> New team
              </>
            )}
          </Button>
        )}
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DDD5] bg-white p-3.5 shadow-2xs">
        <div className="relative w-full sm:max-w-xs">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A7770]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teams by name..."
            aria-label="Search teams"
            className="h-10 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] pl-9 text-sm text-[#292323]"
          />
        </div>
        <span className="text-xs text-[#746967]">
          {teams.length} team{teams.length === 1 ? "" : "s"}
        </span>
      </div>

      {memberActionError && (
        <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {memberActionError}
        </p>
      )}

      {/* Create / Edit Team Form */}
      {canManageTeams && showForm && (
        <form
          onSubmit={handleSave}
          className="animate-page-enter mb-8 space-y-6 rounded-2xl border border-[#E5DDD5] bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-center justify-between border-b border-[#EFEAE4] pb-4">
            <h2 className="font-serif text-2xl text-[#292323]">
              {editingTeam ? `Edit "${editingTeam.name}"` : "Create a new team"}
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="teamName" className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
                Team name
              </Label>
              <Input
                id="teamName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Product Launch Squad"
                className="h-11 rounded-lg border-[#DED4CB] bg-[#FAF7F4] text-[#292323]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="teamLeader" className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
                Team leader (optional)
              </Label>
              <select
                id="teamLeader"
                value={leaderId}
                onChange={(e) => setLeaderId(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#DED4CB] bg-[#FAF7F4] px-3 text-sm text-[#292323]"
              >
                <option value="">No leader assigned</option>
                {assignableUsers.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="teamDesc" className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
                Description (optional)
              </Label>
              <Input
                id="teamDesc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What this team collaborates on"
                className="h-11 rounded-lg border-[#DED4CB] bg-[#FAF7F4] text-[#292323]"
              />
            </div>
          </div>

          {sharedTasks.length > 0 && (
            <div className="space-y-2.5">
              <Label className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
                Link shared tasks (optional)
              </Label>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {sharedTasks.map((t) => {
                  const selected = selectedTaskIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleSharedTask(t)}
                      className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs transition ${
                        selected
                          ? "border-[#7B1D20] bg-[#7B1D20] text-white shadow-xs"
                          : "border-[#E5DDD5] bg-[#FAF7F4] text-[#292323] hover:border-[#7B1D20]/50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{t.title}</p>
                        <p className={`mt-0.5 truncate ${selected ? "text-white/80" : "text-[#746967]"}`}>
                          {t.assignedName}
                        </p>
                      </div>
                      {selected && <Check size={15} className="ml-2 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <Label className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]">
              Team members
            </Label>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {assignableUsers.map((emp) => {
                const selected = memberIds.includes(emp._id);
                return (
                  <button
                    key={emp._id}
                    type="button"
                    onClick={() => toggleMember(emp._id)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${
                      selected
                        ? "border-[#7B1D20] bg-[#7B1D20] text-white shadow-xs"
                        : "border-[#E5DDD5] bg-[#FAF7F4] text-[#292323] hover:border-[#7B1D20]/50"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                        selected ? "bg-white/20 text-white" : "bg-[#7B1D20]/10 text-[#7B1D20]"
                      }`}
                    >
                      {initialsOf(emp.name)}
                    </span>
                    <span className="truncate font-medium">{emp.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {formError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#7B1D20] px-6 text-white hover:bg-[#641619]"
            >
              {saving ? "Saving..." : editingTeam ? "Save team" : "Create team"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={resetForm}
              className="rounded-lg border-[#DED4CB]"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading && <LoadingState text="Loading teams..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadAll} />}

      {!loading && !error && teams.length === 0 && (
        <EmptyState message={search ? "No teams match your search." : "No teams have been created yet."}>
          {canManageTeams && !search && (
            <Button onClick={openCreate} className="rounded-lg bg-[#7B1D20] text-white hover:bg-[#641619]">
              Create first team
            </Button>
          )}
        </EmptyState>
      )}

      {!loading && !error && teams.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          {teams.map((team) => {
            const isMember = (team.members || []).some(
              (m) => String(m?._id ?? m) === String(myId)
            );
            const memberIdSet = new Set((team.members || []).map((m) => String(m?._id ?? m)));
            const availableToAdd = assignableUsers.filter((u) => !memberIdSet.has(String(u._id)));

            return (
              <Card
                key={team._id}
                className="rounded-2xl border border-[#E5DDD5] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <CardContent className="space-y-5 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20]">
                          <Layers size={17} />
                        </span>
                        <h2 className="font-serif text-2xl text-[#292323]">{team.name}</h2>
                        {!canManageTeams && isMember && (
                          <span className="rounded-full bg-[#7B1D20] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                            Your team
                          </span>
                        )}
                      </div>
                      {team.description && (
                        <p className="mt-2 text-xs leading-5 text-[#746967]">{team.description}</p>
                      )}
                      {team.leader && (
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                          <Crown size={11} /> Leader: {team.leader.name}
                        </p>
                      )}
                    </div>

                    {canManageTeams && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(team)}
                          aria-label={`Edit ${team.name}`}
                          className="rounded-lg p-2 text-[#7B1D20] transition hover:bg-[#7B1D20]/10"
                        >
                          <Pencil size={15} />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => setToDelete(team)}
                            aria-label={`Delete ${team.name}`}
                            className="rounded-lg p-2 text-[#7B1D20] transition hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Members */}
                  <div>
                    <p className="mb-2.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                      <Users size={12} /> Members ({team.members?.length ?? 0})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(team.members || []).map((m) => (
                        <div
                          key={m._id}
                          className="inline-flex items-center gap-2 rounded-full border border-[#E5DDD5] bg-[#FAF7F4] py-1 pl-1 pr-2.5 text-xs"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7B1D20] text-[10px] font-semibold text-white">
                            {initialsOf(m.name)}
                          </span>
                          <span className="font-medium text-[#292323]">
                            {m.name}
                            {String(m._id) === String(myId) && " (you)"}
                          </span>
                          {canManageTeams && (team.members?.length ?? 0) > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(team._id, m._id)}
                              aria-label={`Remove ${m.name}`}
                              className="rounded-full p-0.5 text-[#8A7B75] hover:bg-red-50 hover:text-red-700"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {canManageTeams && availableToAdd.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <select
                          value={memberPick[team._id] || ""}
                          onChange={(e) =>
                            setMemberPick((prev) => ({ ...prev, [team._id]: e.target.value }))
                          }
                          aria-label={`Add member to ${team.name}`}
                          className="h-9 rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 text-xs text-[#292323]"
                        >
                          <option value="">Add employee to team...</option>
                          {availableToAdd.map((u) => (
                            <option key={u._id} value={u._id}>
                              {u.name} ({u.role})
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleAddMember(team._id)}
                          disabled={!memberPick[team._id]}
                          className="h-9 rounded-lg border-[#DED4CB] px-3 text-xs text-[#7B1D20]"
                        >
                          <UserPlus size={13} className="mr-1.5" /> Add
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Linked projects */}
                  {team.projects?.length > 0 && (
                    <div>
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                        Projects ({team.projects.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {team.projects.map((p) => (
                          <Link
                            key={p._id}
                            to={`/projects/${p._id}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD5] bg-[#FAF7F4] px-3 py-1 text-xs font-medium text-[#292323] hover:border-[#7B1D20] hover:text-[#7B1D20]"
                          >
                            <FolderKanban size={12} className="text-[#7B1D20]" /> {p.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Shared tasks */}
                  <div>
                    <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                      Team tasks ({team.tasks?.length ?? 0})
                    </p>
                    {(!team.tasks || team.tasks.length === 0) ? (
                      <p className="rounded-xl bg-[#FAF7F4] p-3 text-xs text-[#746967]">
                        No tasks linked yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {team.tasks.map((t) => (
                          <Link
                            key={t._id}
                            to={`/tasks/${t._id}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] p-3 transition hover:border-[#7B1D20]/40 hover:bg-white"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#292323]">{t.title}</p>
                              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#746967]">
                                <CalendarDays size={11} /> {formatDate(String(t.dueDate).slice(0, 10))}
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
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this team?"
        message={
          toDelete
            ? `"${toDelete.name}" will be removed. Its tasks and projects will remain.`
            : ""
        }
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
