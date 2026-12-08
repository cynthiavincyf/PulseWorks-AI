import Task, { PRIORITIES, STATUSES, MAX_ASSIGNEES } from "../models/Task.js";
import Team, { MIN_TEAM_MEMBERS } from "../models/Team.js";
import User from "../models/User.js";
import cloudinary from "../config/CloudinaryConfig.js";
import {
  isAdmin,
  isAdminOrManager,
  canViewTask,
  canEditTask,
  canDeleteTask,
} from "../utils/permissions.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Only these fields can be set by the client (blocks createdBy, images, _id, etc.)
const ALLOWED = ["title", "description", "assignedTo", "priority", "dueDate", "status"];
const pick = (body = {}) =>
  Object.fromEntries(ALLOWED.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

const POPULATE = [
  { path: "assignedTo", select: "name email role" },
  { path: "team", select: "name members" },
];

// Handles validation errors, bad IDs and unexpected errors in one place
const handleError = (err, res) => {
  if (err.name === "ValidationError")
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === "CastError")
    return res.status(400).json({ message: `Invalid ${err.path}` });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};

// The client may send one ID or a list of IDs. Returns a list of unique text IDs,
// or null if anything other than text was sent (blocks injection like {"$ne": ""}).
const normalizeAssignees = (value) => {
  const list = Array.isArray(value) ? value : [value];
  if (!list.every((item) => typeof item === "string")) return null;
  return [...new Set(list)];
};

// Checks the list: at least one, not too many, valid IDs, and every user exists
async function checkAssignees(ids) {
  if (ids.length === 0)
    return { code: 400, message: "Assign the task to at least one employee" };
  if (ids.length > MAX_ASSIGNEES)
    return { code: 400, message: `A task can be assigned to at most ${MAX_ASSIGNEES} employees` };
  if (!ids.every(isValidId)) return { code: 400, message: "Invalid assigned employee ID" };
  const found = await User.countDocuments({
    _id: { $in: ids },
    role: { $in: ["employee", "manager"] },
  });
  if (found !== ids.length)
    return { code: 404, message: "One or more assigned employees were not found" };
  return null;
}

// Resolves a team assignment when 2+ employees share the same task.
async function resolveTeamForTask({ teamId, teamName, assignees, userId }) {
  const hasTeamId = typeof teamId === "string" && teamId.trim().length > 0;
  const hasTeamName = typeof teamName === "string" && teamName.trim().length > 0;

  if (!hasTeamId && !hasTeamName) {
    return teamId === null || teamId === "" ? { team: null } : { skipped: true };
  }

  if (!Array.isArray(assignees) || assignees.length < MIN_TEAM_MEMBERS) {
    return {
      error: {
        code: 400,
        message: "A team can only be assigned when two or more employees share the task",
      },
    };
  }

  if (hasTeamId) {
    if (!isValidId(teamId)) return { error: { code: 400, message: "Invalid team ID" } };
    const team = await Team.findByIdAndUpdate(
      teamId,
      { $addToSet: { members: { $each: assignees } } },
      { new: true }
    );
    if (!team) return { error: { code: 404, message: "Team not found" } };
    return { team: team._id };
  }

  const trimmed = teamName.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { error: { code: 400, message: "Team name must be between 2 and 80 characters" } };
  }

  let team = await Team.findOne({ name: new RegExp(`^${escapeRegex(trimmed)}$`, "i") });
  if (team) {
    team = await Team.findByIdAndUpdate(
      team._id,
      { $addToSet: { members: { $each: assignees } } },
      { new: true }
    );
  } else {
    team = await Team.create({
      name: trimmed,
      members: assignees,
      createdBy: userId,
    });
  }
  return { team: team._id };
}

// GET /api/tasks   (RBAC: admin sees all; manager & employee see permitted tasks)
export const getTasks = async (req, res) => {
  try {
    const { status, priority } = req.query;
    const filter = {};

    if (!isAdmin(req)) {
      filter.$or = [{ assignedTo: req.userId }, { createdBy: req.userId }];
    }

    if (status !== undefined) {
      if (typeof status !== "string" || !STATUSES.includes(status))
        return res.status(400).json({ message: "Invalid status filter" });
      filter.status = status;
    }
    if (priority !== undefined) {
      if (typeof priority !== "string" || !PRIORITIES.includes(priority))
        return res.status(400).json({ message: "Invalid priority filter" });
      filter.priority = priority;
    }

    res.json(await Task.find(filter).populate(POPULATE).sort({ createdAt: -1 }));
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/tasks/:id
export const getTaskById = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid task ID" });
    const task = await Task.findById(req.params.id).populate(POPULATE);
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (!canViewTask(req, task))
      return res.status(403).json({ message: "You do not have permission to view this task" });
    res.json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/tasks   (admin and manager)
export const createTask = async (req, res) => {
  try {
    const data = pick(req.body);

    if (data.assignedTo !== undefined) {
      const ids = normalizeAssignees(data.assignedTo);
      if (!ids) return res.status(400).json({ message: "Invalid assigned employee ID" });
      data.assignedTo = ids;
    }

    if (!isAdminOrManager(req)) {
      return res.status(403).json({ message: "Only an admin or manager can create tasks" });
    }

    if (data.assignedTo === undefined)
      return res.status(400).json({ message: "Assign the task to at least one employee" });

    const problem = await checkAssignees(data.assignedTo);
    if (problem) return res.status(problem.code).json({ message: problem.message });

    const teamResult = await resolveTeamForTask({
      teamId: req.body?.teamId,
      teamName: req.body?.teamName,
      assignees: data.assignedTo,
      userId: req.userId,
    });
    if (teamResult.error)
      return res.status(teamResult.error.code).json({ message: teamResult.error.message });
    if (!teamResult.skipped) data.team = teamResult.team;

    const task = await Task.create({ ...data, createdBy: req.userId });
    await task.populate(POPULATE);
    res.status(201).json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/tasks/:id
//   admin / manager (on permitted tasks) : any field, including assignees and team
//   employee (on permitted tasks)        : any field except assignees or team
//   everyone else                        : 403
export const updateTask = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid task ID" });

    const existing = await Task.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Task not found" });

    if (!canEditTask(req, existing))
      return res.status(403).json({ message: "You can only edit your own tasks" });

    const data = pick(req.body);

    if (data.assignedTo !== undefined) {
      const ids = normalizeAssignees(data.assignedTo);
      if (!ids) return res.status(400).json({ message: "Invalid assigned employee ID" });
      data.assignedTo = ids;

      // Only an admin or manager can change who a task is assigned to
      if (!isAdminOrManager(req)) {
        const current = (Array.isArray(existing.assignedTo) ? existing.assignedTo : [existing.assignedTo])
          .map((person) => String(person?._id ?? person))
          .sort();
        const sent = [...ids].sort();
        const unchanged = current.length === sent.length && current.every((id, i) => id === sent[i]);
        if (!unchanged)
          return res.status(403).json({ message: "Only an admin or manager can assign tasks to other employees" });
        delete data.assignedTo; // unchanged, nothing to update
      }
    }

    if (!isAdminOrManager(req) && (req.body?.teamId !== undefined || req.body?.teamName !== undefined)) {
      const requestedTeamId = req.body?.teamId ?? "";
      const existingTeamId = existing.team ? String(existing.team) : "";
      if (String(requestedTeamId) !== existingTeamId || req.body?.teamName) {
        return res.status(403).json({ message: "Only an admin or manager can assign tasks to teams" });
      }
    }

    if (data.assignedTo !== undefined) {
      const problem = await checkAssignees(data.assignedTo);
      if (problem) return res.status(problem.code).json({ message: problem.message });
    }

    const effectiveAssignees =
      data.assignedTo ??
      (Array.isArray(existing.assignedTo) ? existing.assignedTo : [existing.assignedTo]).map((p) =>
        String(p?._id ?? p)
      );

    if (isAdminOrManager(req) && (req.body?.teamId !== undefined || req.body?.teamName !== undefined)) {
      const teamResult = await resolveTeamForTask({
        teamId: req.body?.teamId,
        teamName: req.body?.teamName,
        assignees: effectiveAssignees,
        userId: req.userId,
      });
      if (teamResult.error)
        return res.status(teamResult.error.code).json({ message: teamResult.error.message });
      if (!teamResult.skipped) data.team = teamResult.team;
    } else if (isAdminOrManager(req) && existing.team) {
      if (effectiveAssignees.length < MIN_TEAM_MEMBERS) {
        data.team = null;
      } else if (data.assignedTo !== undefined) {
        await Team.findByIdAndUpdate(existing.team, {
          $addToSet: { members: { $each: effectiveAssignees } },
        });
      }
    }

    if (Object.keys(data).length === 0)
      return res.status(400).json({ message: "No valid fields to update" });

    const task = await Task.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    }).populate(POPULATE);
    res.json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// DELETE /api/tasks/:id   (admin only)
export const deleteTask = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid task ID" });

    const existing = await Task.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Task not found" });

    if (!canDeleteTask(req, existing))
      return res.status(403).json({ message: "Only an admin can delete tasks" });

    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    // Remove the task's images from Cloudinary (a failure is logged, not fatal)
    await Promise.all(
      (task.images || []).map((img) =>
        cloudinary.uploader
          .destroy(img.publicId)
          .catch((e) => console.error("Image cleanup failed:", e))
      )
    );

    res.json({ message: "Task deleted", task });
  } catch (err) {
    handleError(err, res);
  }
};