import { useRef } from "react";
import { useNavigate } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import { ErrorState, LoadingState } from "@/components/common/States";
import TaskForm from "@/components/tasks/TaskForm";
import useUsers from "@/hooks/useUsers";
import { addTaskImages, createTask } from "@/services/taskService";

export default function CreateTaskPage() {
  const navigate = useNavigate();
  const { users, loading, error, reload } = useUsers();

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
        eyebrow="Workspace / New task"
        title="Create a"
        accent="new task."
        description="Fill in the details and watch your task card take shape."
      />
      {loading && <LoadingState text="Loading users..." />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && (
        <TaskForm
          mode="create"
          employees={users}
          onSubmit={handleSubmit}
          onDone={handleDone}
          onCancel={() => navigate("/tasks")}
        />
      )}
    </>
  );
}