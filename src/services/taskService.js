import { api } from "@/lib/api";

// The pages use mock data when this is true. false = real backend (MongoDB).
// The pages do not change either way.
const USE_MOCK = false;

const isObjectId = (v) => typeof v === "string" && /^[a-f\d]{24}$/i.test(v);

// Backend task  ->  the shape the pages already expect
const toUI = (t) => ({
  id: t._id,
  title: t.title,
  description: t.description,
  assignedEmployee: t.assignedTo?.name ?? "Unassigned",
  assignedEmployeeId: t.assignedTo?._id ?? (isObjectId(t.assignedTo) ? t.assignedTo : ""),
  priority: t.priority,
  dueDate: t.dueDate ? String(t.dueDate).slice(0, 10) : "",
  status: t.status,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
});

// Form values  ->  what the backend accepts
const toBody = (u = {}) => {
  const body = {};
  if (u.title !== undefined) body.title = u.title;
  if (u.description !== undefined) body.description = u.description;
  if (u.priority !== undefined) body.priority = u.priority;
  if (u.dueDate !== undefined) body.dueDate = u.dueDate;
  if (u.status !== undefined) body.status = u.status;

  // The backend needs a real user ID. Names like "Employee 1" are skipped.
  const assignee = u.assignedEmployeeId ?? u.assignedTo ?? u.assignedEmployee;
  if (isObjectId(assignee)) body.assignedTo = assignee;
  return body;
};

// ---------- Tasks ----------

export const getTasks = async () => {
  const tasks = await api("/tasks");
  return tasks.map(toUI);
};

export const getTaskById = async (id) => toUI(await api(`/tasks/${id}`));

export const createTask = async (task) =>
  toUI(await api("/tasks", { method: "POST", body: toBody(task) }));

export const updateTask = async (id, updates) =>
  toUI(await api(`/tasks/${id}`, { method: "PUT", body: toBody(updates) }));

export const deleteTask = async (id) => api(`/tasks/${id}`, { method: "DELETE" });

// ---------- Employees (users from the database) ----------

export const getEmployees = async () => {
  const users = await api("/users");
  return users.map((u) => ({ id: u._id, name: u.name, email: u.email }));
};

export { USE_MOCK };