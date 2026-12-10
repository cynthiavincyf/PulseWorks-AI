import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/States";
import TaskForm from "@/components/tasks/TaskForm";
import useUsers from "@/hooks/useUsers";
import { getProjects } from "@/services/projectService";
import { getTaskById, updateTask } from "@/services/taskService";
import { getTeams } from "@/services/teamService";
import { getCurrentUser } from "@/lib/auth";

export default function EditTaskPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = getCurrentUser();
  const myId = me?.id ?? me?._id;
  const isAdmin = me?.role === "admin";
  const isManager = me?.role === "manager";
  const canAssign = isAdmin || isManager;
  const { users, loading: usersLoading, error: usersError, reload } = useUsers(canAssign);
  const [task, setTask] = useState(null);
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const employees = useMemo(
    () => users.filter((u) => u.role === "employee" || u.role === "manager"),
    [users]
  );

  const loadTask = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [loadedTask, loadedTeams, loadedProjects] = await Promise.all([
        getTaskById(id),
        canAssign ? getTeams().catch(() => []) : Promise.resolve([]),
        canAssign ? getProjects().catch(() => []) : Promise.resolve([]),
      ]);
      setTask(loadedTask);
      setTeams(loadedTeams);
      setProjects(loadedProjects);
    } catch (err) {
      setError(err.message || "Could not load this task.");
    } finally {
      setLoading(false);
    }
  }, [id, canAssign]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const isMine =
    task &&
    ((Array.isArray(task.assignedTo) ? task.assignedTo : []).includes(myId) ||
      task.createdBy === myId);
  const notAllowed = task && !isAdmin && !isManager && !isMine;

  const retry = () => {
    if (error) loadTask();
    if (usersError) reload();
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Edit task"
        title="Edit"
        accent="task."
        description="Update the details and save your changes."
      />
      {(loading || usersLoading) && <LoadingState text="Loading task..." />}
      {!loading && !usersLoading && (error || usersError) && (
        <ErrorState message={error || usersError} onRetry={retry} />
      )}
      {!loading && !usersLoading && !error && !usersError && notAllowed && (
        <ErrorState message="You can only edit your own tasks." />
      )}
      {!loading && !usersLoading && !error && !usersError && task && !notAllowed && (
        <TaskForm
          key={task.id}
          mode="edit"
          task={task}
          employees={employees}
          teams={teams}
          projects={projects}
          onSubmit={(data) => updateTask(id, data)}
          onDone={() => navigate(`/tasks/${id}`)}
          onCancel={() => navigate(`/tasks/${id}`)}
        />
      )}
    </>
  );
}
