import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/States";
import TaskForm from "@/components/tasks/TaskForm";
import { getTaskById, updateTask } from "@/services/taskService";

export default function EditTaskPage() {
  const { id } = useParams();
  const navigate = useNavigate();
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

  return (
    <>
      <PageHeader
        eyebrow="Workspace / Edit task"
        title="Edit"
        accent="task."
        description="Update the details and save your changes."
      />
      {loading && <LoadingState text="Loading task..." />}
      {!loading && error && <ErrorState message={error} onRetry={loadTask} />}
      {!loading && !error && task && (
        <TaskForm
          key={task.id}
          mode="edit"
          task={task}
          onSubmit={(data) => updateTask(id, data)}
          onDone={() => navigate(`/tasks/${id}`)}
          onCancel={() => navigate(`/tasks/${id}`)}
        />
      )}
    </>
  );
}
