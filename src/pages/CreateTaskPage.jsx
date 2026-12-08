import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/States";
import TaskForm from "@/components/tasks/TaskForm";
import useUsers from "@/hooks/useUsers";
import { addTaskImages, createTask } from "@/services/taskService";
import { getTeams } from "@/services/teamService";

export default function CreateTaskPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { users, loading, error, reload } = useUsers();
  const [teams, setTeams] = useState([]);

  const employees = useMemo(() => users.filter((u) => u.role === "employee"), [users]);
  const initialAssignees = useMemo(() => {
    const single = searchParams.get("assignee");
    const many = searchParams.get("assignees");
    const list = [];
    if (single) list.push(single);
    if (many) list.push(...many.split(",").map((v) => v.trim()).filter(Boolean));
    return [...new Set(list)];
  }, [searchParams]);

  const loadTeams = useCallback(async () => {
    try {
      setTeams(await getTeams());
    } catch {
      setTeams([]);
    }
  }, []);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  // Remembers what happened, so onDone knows where to go
  const outcome = useRef({ taskId: null, notice: "" });

  const handleSubmit = async (data, files = []) => {
    outcome.current = { taskId: null, notice: "" };

    // 1. Create the task. If this fails, the form shows the error and nothing is saved.
    const task = await createTask(data);
    outcome.current.taskId = task.id;

    // 2. Upload the images to the new task
    if (files.length > 0) {
      try {
        await addTaskImages(task.id, files);
      } catch (err) {
        // The task already exists, so do not make the user submit again
        outcome.current.notice = `The task was created, but the images could not be uploaded: ${err.message}`;
      }
    }
  };

  const handleDone = () => {
    const { taskId, notice } = outcome.current;
    if (notice && taskId) {
      navigate(`/tasks/${taskId}`, { state: { notice } });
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
        description="Assign work to one or more employees. Select 2+ employees to group them into a team."
      />
      {loading && <LoadingState text="Loading employees..." />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && (
        <TaskForm
          mode="create"
          employees={employees}
          teams={teams}
          initialAssignees={initialAssignees}
          onSubmit={handleSubmit}
          onDone={handleDone}
          onCancel={() => navigate("/tasks")}
        />
      )}
    </>
  );
}
