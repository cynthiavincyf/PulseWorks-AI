import { api } from "@/lib/api";
import { mockTasks, setMockTasks } from "@/mocks/tasks";

// Flip to false when the backend is ready. Pages do not change.
const USE_MOCK = true;
const delay = (data) => new Promise((res) => setTimeout(() => res(data), 400));

export const getTasks = async () => {
  if (USE_MOCK) return delay([...mockTasks]);
  return api("/tasks");
};

export const getTaskById = async (id) => {
  if (USE_MOCK) {
    const task = mockTasks.find((t) => t.id === Number(id));
    if (!task) throw new Error("Task not found.");
    return delay({ ...task });
  }
  return api(`/tasks/${id}`);
};

export const createTask = async (task) => {
  if (USE_MOCK) {
    const newTask = { ...task, id: Date.now(), status: task.status || "Pending" };
    setMockTasks([newTask, ...mockTasks]);
    return delay(newTask);
  }
  return api("/tasks", { method: "POST", body: task });
};

export const updateTask = async (id, updates) => {
  if (USE_MOCK) {
    setMockTasks(mockTasks.map((t) => (t.id === Number(id) ? { ...t, ...updates } : t)));
    return delay({ id: Number(id), ...updates });
  }
  return api(`/tasks/${id}`, { method: "PUT", body: updates });
};

export const deleteTask = async (id) => {
  if (USE_MOCK) {
    setMockTasks(mockTasks.filter((t) => t.id !== Number(id)));
    return delay({ success: true });
  }
  return api(`/tasks/${id}`, { method: "DELETE" });
};
