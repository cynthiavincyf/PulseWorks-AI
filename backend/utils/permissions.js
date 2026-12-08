// Who may do what with a task (RBAC + ownership).
//   Admin    : view, create, assign, edit, and delete any task; manage teams.
//   Manager  : create and assign tasks; view, edit, and manage tasks they created or are assigned to.
//   Employee : view and update only their permitted tasks (assigned to or created by them); cannot assign or delete.
const sameId = (a, b) => String(a?._id ?? a) === String(b);

const asList = (value) => (Array.isArray(value) ? value : value ? [value] : []);

export const isAdmin = (req) => req.userRole === "admin";
export const isManager = (req) => req.userRole === "manager";
export const isAdminOrManager = (req) => isAdmin(req) || isManager(req);
export const isCreator = (req, task) => sameId(task.createdBy, req.userId);
export const isAssignee = (req, task) =>
  asList(task.assignedTo).some((person) => sameId(person, req.userId));
export const isOwner = (req, task) => isCreator(req, task) || isAssignee(req, task);

export const canViewTask = (req, task) => isAdmin(req) || isOwner(req, task);
export const canEditTask = (req, task) => isAdmin(req) || isOwner(req, task);
export const canDeleteTask = (req) => isAdmin(req);
