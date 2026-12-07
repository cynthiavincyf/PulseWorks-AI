import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/States";
import TaskForm from "@/components/tasks/TaskForm";
import useUsers from "@/hooks/useUsers";
import { getTaskById, updateTask } from "@/services/taskService";

export default function EditTaskPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { users, loading: usersLoading, error: usersError, reload } = useUsers();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      {!loading && !usersLoading && !error && !usersError && task && (
        <TaskForm
          key={task.id}
          mode="edit"
          task={task}
          employees={users}
          onSubmit={(data) => updateTask(id, data)}
          onDone={() => navigate(`/tasks/${id}`)}
          onCancel={() => navigate(`/tasks/${id}`)}
        />
      )}
    </>
  );
}
