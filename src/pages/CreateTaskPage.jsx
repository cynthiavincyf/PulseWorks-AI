import { useNavigate } from "react-router-dom";

import PageHeader from "@/components/common/PageHeader";
import TaskForm from "@/components/tasks/TaskForm";
import { createTask } from "@/services/taskService";

export default function CreateTaskPage() {
  const navigate = useNavigate();

  // Saves the task to the backend (MongoDB) and logs the data
  const handleSubmit = async (data) => {
    console.log("Task Submitted:", data);
    const saved = await createTask(data);
    console.log("Task Created Successfully:", saved);
    return saved;
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace / New task"
        title="Create a"
        accent="new task."
        description="Fill in the details and watch your task card take shape."
      />
      <TaskForm
        mode="create"
        onSubmit={handleSubmit}
        onDone={() => navigate("/tasks")}
        onCancel={() => navigate("/tasks")}
      />
    </>
  );
}