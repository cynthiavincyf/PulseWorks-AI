import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/States";
import TaskForm from "@/components/tasks/TaskForm";
import useUsers from "@/hooks/useUsers";
import { addTaskImages, createTask } from "@/services/taskService";
import { getProjects } from "@/services/projectService";
import { getTeams } from "@/services/teamService";

export default function CreateTaskPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { users, loading, error, reload } = useUsers();
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);

  const employees = useMemo(
    () => users.filter((u) => u.role === "employee" || u.role === "manager"),
    [users]
  );
  const initialAssignees = useMemo(() => {
    const single = searchParams.get("assignee");
    const many = searchParams.get("assignees");
    const list = [];
    if (single) list.push(single);
    if (many) list.push(...many.split(",").map((v) => v.trim()).filter(Boolean));
    return [...new Set(list)];
  }, [searchParams]);
  const initialProjectId = searchParams.get("projectId") || "";

  const loadRefs = useCallback(async () => {
    const [loadedTeams, loadedProjects] = await Promise.all([
      getTeams().catch(() => []),
      getProjects().catch(() => []),
    ]);
    setTeams(loadedTeams);
    setProjects(loadedProjects);
  }, []);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const outcome = useRef({ taskId: null, notice: "" });

  const handleSubmit = async (data, files = []) => {
    outcome.current = { taskId: null, notice: "" };
    const task = await createTask(data);
    outcome.current.taskId = task.id;

    if (files.length > 0) {
      try {
        await addTaskImages(task.id, files);
      } catch (err) {
        outcome.current.notice = `The task was created, but the images could not be uploaded: ${err.message}`;
      }
    }
  };

  const handleDone = () => {
    const { taskId, notice } = outcome.current;
    if (notice && taskId) {
      navigate(`/tasks/${taskId}`, { state: { notice } });
    } else if (initialProjectId) {
      navigate(`/projects/${initialProjectId}`);
    } else {
      navigate("/tasks");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Assign task"
        title="Assign a"
        accent="new task."
        description="Assign work to employees, link a project, and optionally group 2+ assignees into a team."
      />
      {loading && <LoadingState text="Loading employees..." />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && (
        <TaskForm
          mode="create"
          employees={employees}
          teams={teams}
          projects={projects}
          initialAssignees={initialAssignees}
          initialProjectId={initialProjectId}
          onSubmit={handleSubmit}
          onDone={handleDone}
          onCancel={() => navigate(initialProjectId ? `/projects/${initialProjectId}` : "/tasks")}
        />
      )}
    </>
  );
}
