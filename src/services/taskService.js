import { api } from "@/lib/api";

// Must match the field name in the backend: upload.array("images", ...) in middleware/upload.js
const IMAGE_FIELD = "images";

// MongoDB shape -> shape the pages use
const fromApi = (t) => ({
  id: t._id,
  title: t.title,
  description: t.description,
  assignedTo: t.assignedTo?._id ?? t.assignedTo ?? "",
  assignedName: t.assignedTo?.name ?? "Unassigned",
  priority: t.priority,
  dueDate: t.dueDate ? String(t.dueDate).slice(0, 10) : "", // "2026-12-05"
  status: t.status,
  images: (t.images ?? []).map((img) => ({ id: img._id, url: img.url })),
});

// Shape the pages use -> only the fields the backend accepts
const toApi = ({ title, description, assignedTo, priority, dueDate, status }) => ({
  title,
  description,
  assignedTo,
  priority,
  dueDate,
  status,
});

export const getTasks = async () => (await api("/tasks")).map(fromApi);

export const getTaskById = async (id) => fromApi(await api(`/tasks/${id}`));

export const createTask = async (task) =>
  fromApi(await api("/tasks", { method: "POST", body: toApi(task) }));

export const updateTask = async (id, updates) =>
  fromApi(await api(`/tasks/${id}`, { method: "PUT", body: toApi(updates) }));

export const deleteTask = (id) => api(`/tasks/${id}`, { method: "DELETE" });

// Upload one or more images to an existing task (max 5 per task, 2 MB each)
export const addTaskImages = async (taskId, files) => {
  const formData = new FormData();
  files.forEach((file) => formData.append(IMAGE_FIELD, file));

  return fromApi(
    await api(`/tasks/${taskId}/images`, {
      method: "POST",
      body: formData,
      headers: { "Content-Type": "multipart/form-data" },
    })
  );
};

// Delete one image from a task
export const removeTaskImage = async (taskId, imageId) =>
  fromApi(await api(`/tasks/${taskId}/images/${imageId}`, { method: "DELETE" }));