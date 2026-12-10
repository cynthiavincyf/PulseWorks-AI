import { api } from "@/lib/api";

// Must match the field name in the backend: upload.array("images", ...) in middleware/upload.js
const IMAGE_FIELD = "images";

const assignees = (value) => (Array.isArray(value) ? value : value ? [value] : []);

const toQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  });
  return query.toString();
};

export const fromApi = (t) => ({
  id: t._id,
  title: t.title,
  description: t.description,
  assignedTo: assignees(t.assignedTo).map((person) => person?._id ?? person),
  assignedNames: assignees(t.assignedTo).map((person) => person?.name).filter(Boolean),
  assignedName: assignees(t.assignedTo).map((person) => person?.name ?? "Unassigned").join(", "),
  createdBy: t.createdBy?._id ?? t.createdBy ?? "",
  teamId: t.team?._id ?? t.team ?? "",
  teamName: t.team?.name ?? "",
  projectId: t.project?._id ?? t.project ?? "",
  projectName: t.project?.name ?? "",
  priority: t.priority,
  dueDate: t.dueDate ? String(t.dueDate).slice(0, 10) : "",
  status: t.status,
  images: (t.images ?? []).map((img) => ({ id: img._id, url: img.url })),
  comments: (t.comments ?? []).map((c) => ({
    id: c._id,
    text: c.text,
    createdAt: c.createdAt,
    author: c.author && typeof c.author === "object"
      ? { id: c.author._id, name: c.author.name, role: c.author.role }
      : { id: c.author, name: "Member", role: "employee" },
  })),
});

const toApi = ({ title, description, assignedTo, project, teamId, teamName, priority, dueDate, status }) => ({
  title,
  description,
  ...(assignedTo !== undefined
    ? { assignedTo: Array.isArray(assignedTo) ? assignedTo : assignedTo ? [assignedTo] : [] }
    : {}),
  ...(project !== undefined ? { project } : {}),
  ...(teamId !== undefined ? { teamId } : {}),
  ...(teamName !== undefined ? { teamName } : {}),
  priority,
  dueDate,
  status,
});

export const getTasks = async () => (await api("/tasks")).map(fromApi);

export const getTasksPage = async (params) => {
  const res = await api(`/tasks?${toQuery(params)}`);
  return { ...res, data: (res.data || []).map(fromApi) };
};

export const getTaskById = async (id) => fromApi(await api(`/tasks/${id}`));

export const createTask = async (task) =>
  fromApi(await api("/tasks", { method: "POST", body: toApi(task) }));

export const updateTask = async (id, updates) =>
  fromApi(await api(`/tasks/${id}`, { method: "PUT", body: toApi(updates) }));

export const deleteTask = (id) => api(`/tasks/${id}`, { method: "DELETE" });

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

export const removeTaskImage = async (taskId, imageId) =>
  fromApi(await api(`/tasks/${taskId}/images/${imageId}`, { method: "DELETE" }));

export const addTaskComment = async (taskId, text) =>
  fromApi(await api(`/tasks/${taskId}/comments`, { method: "POST", body: { text } }));
