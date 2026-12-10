import Project from "../models/Project.js";
import Task, { PRIORITIES, STATUSES, MAX_ASSIGNEES } from "../models/Task.js";
import Team, { MIN_TEAM_MEMBERS } from "../models/Team.js";
import User from "../models/User.js";
import cloudinary from "../config/CloudinaryConfig.js";
import {
  isAdmin,
  isAdminOrManager,
  isManager,
  canViewTask,
  canEditTask,
  canDeleteTask,
} from "../utils/permissions.js";
import { getTaskRecipientIds, recordAndEmitActivity } from "../utils/notify.js";
import { allPlainText, escapeRegex, pageInfo, parsePagination } from "../utils/query.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

// Only these fields can be set by the client (blocks createdBy, images, _id, etc.)
const ALLOWED = ["title", "description", "assignedTo", "project", "priority", "dueDate", "status"];
const pick = (body = {}) =>
  Object.fromEntries(ALLOWED.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

const POPULATE = [
  { path: "assignedTo", select: "name email role" },
  { path: "team", select: "name members" },
  { path: "project", select: "name status manager" },
  { path: "comments.author", select: "name email role" },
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

const normalizeAssignees = (value) => {
  const list = Array.isArray(value) ? value : [value];
  if (!list.every((item) => typeof item === "string")) return null;
  return [...new Set(list)];
};

async function checkAssignees(ids) {
  if (ids.length === 0)
    return { code: 400, message: "Assign the task to at least one employee" };
  if (ids.length > MAX_ASSIGNEES)
    return { code: 400, message: `A task can be assigned to at most ${MAX_ASSIGNEES} employees` };
  if (!ids.every(isValidId)) return { code: 400, message: "Invalid assigned employee ID" };
  const found = await User.countDocuments({
    _id: { $in: ids },
    role: { $in: ["employee", "manager"] },
    isActive: { $ne: false },
  });
  if (found !== ids.length)
    return { code: 404, message: "One or more assigned employees were not found or are inactive" };
  return null;
}

async function resolveProjectForTask(projectValue) {
  if (projectValue === undefined) return { skipped: true };
  if (projectValue === null || projectValue === "") return { project: null };
  if (!isValidId(projectValue)) return { error: { code: 400, message: "Invalid project ID" } };
  const exists = await Project.exists({ _id: projectValue });
  if (!exists) return { error: { code: 404, message: "Selected project was not found" } };
  return { project: projectValue };
}

// Resolves a team assignment when employees share a task.
async function resolveTeamForTask({ teamId, teamName, assignees, userId }) {
  const hasTeamId = typeof teamId === "string" && teamId.trim().length > 0;
  const hasTeamName = typeof teamName === "string" && teamName.trim().length > 0;

  if (!hasTeamId && !hasTeamName) {
    return teamId === null || teamId === "" ? { team: null } : { skipped: true };
  }

  if (!Array.isArray(assignees) || assignees.length < Math.max(2, MIN_TEAM_MEMBERS)) {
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

async function buildTaskRoleFilter(req) {
  if (isAdmin(req)) return {};
  if (isManager(req)) {
    const managedProjects = await Project.find({
      $or: [{ manager: req.userId }, { createdBy: req.userId }],
    }).select("_id");
    const managedProjectIds = managedProjects.map((p) => p._id);
    return {
      $or: [
        { assignedTo: req.userId },
        { createdBy: req.userId },
        ...(managedProjectIds.length ? [{ project: { $in: managedProjectIds } }] : []),
      ],
    };
  }
  return { $or: [{ assignedTo: req.userId }, { createdBy: req.userId }] };
}

// GET /api/tasks   (RBAC + search, filters, and optional pagination)
export const getTasks = async (req, res) => {
  try {
    const { search, status, priority, projectId, assignedTo } = req.query;
    if (!allPlainText({ search, status, priority, projectId, assignedTo }))
      return res.status(400).json({ message: "Invalid filter" });

    const clauses = [await buildTaskRoleFilter(req)];

    if (status) {
      if (!STATUSES.includes(status))
        return res.status(400).json({ message: "Invalid status filter" });
      clauses.push({ status });
    }
    if (priority) {
      if (!PRIORITIES.includes(priority))
        return res.status(400).json({ message: "Invalid priority filter" });
      clauses.push({ priority });
    }
    if (projectId) {
      if (!isValidId(projectId)) return res.status(400).json({ message: "Invalid project filter" });
      clauses.push({ project: projectId });
    }
    if (assignedTo) {
      if (!isValidId(assignedTo))
        return res.status(400).json({ message: "Invalid assignee filter" });
      clauses.push({ assignedTo });
    }
    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), "i");
      clauses.push({ $or: [{ title: pattern }, { description: pattern }] });
    }

    const filter = clauses.length === 1 ? clauses[0] : { $and: clauses };

    if (req.query.page === undefined && req.query.limit === undefined) {
      return res.json(await Task.find(filter).populate(POPULATE).sort({ createdAt: -1 }));
    }

    const paging = parsePagination(req.query);
    if (paging.error) return res.status(400).json({ message: paging.error });

    const [tasks, total] = await Promise.all([
      Task.find(filter).populate(POPULATE).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
      Task.countDocuments(filter),
    ]);

    res.json({ data: tasks, ...pageInfo(total, paging.page, paging.limit) });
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

    let permitted = canViewTask(req, task);
    if (!permitted && isManager(req) && task.project) {
      const proj = task.project;
      if (String(proj.manager) === String(req.userId)) permitted = true;
    }
    if (!permitted)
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

    const projectResult = await resolveProjectForTask(data.project);
    if (projectResult.error)
      return res.status(projectResult.error.code).json({ message: projectResult.error.message });
    if (!projectResult.skipped) data.project = projectResult.project;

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

    const recipientIds = await getTaskRecipientIds(task);
    await recordAndEmitActivity({
      type: "task_created",
      category: "task",
      message: `Assigned task "${task.title}" (${task.priority} priority)`,
      performedBy: req.userId,
      targetTeam: task.team?._id ?? task.team,
      targetProject: task.project?._id ?? task.project,
      targetTask: task._id,
      recipientIds,
      broadcastAdmins: true,
    });

    res.status(201).json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/tasks/:id
export const updateTask = async (req, res) => {
  try {
    if (!isValidId(req.params.id))
      return res.status(400).json({ message: "Invalid task ID" });

    const existing = await Task.findById(req.params.id).populate("project", "manager");
    if (!existing) return res.status(404).json({ message: "Task not found" });

    let allowed = canEditTask(req, existing);
    if (!allowed && isManager(req) && existing.project) {
      if (String(existing.project.manager) === String(req.userId)) allowed = true;
    }
    if (!allowed)
      return res.status(403).json({ message: "You can only edit your own tasks" });

    const data = pick(req.body);

    if (data.assignedTo !== undefined) {
      const ids = normalizeAssignees(data.assignedTo);
      if (!ids) return res.status(400).json({ message: "Invalid assigned employee ID" });
      data.assignedTo = ids;

      if (!isAdminOrManager(req)) {
        const current = (Array.isArray(existing.assignedTo) ? existing.assignedTo : [existing.assignedTo])
          .map((person) => String(person?._id ?? person))
          .sort();
        const sent = [...ids].sort();
        const unchanged = current.length === sent.length && current.every((id, i) => id === sent[i]);
        if (!unchanged)
          return res.status(403).json({ message: "Only an admin or manager can assign tasks to other employees" });
        delete data.assignedTo;
      }
    }

    if (!isAdminOrManager(req)) {
      if (req.body?.teamId !== undefined || req.body?.teamName !== undefined) {
        const requestedTeamId = req.body?.teamId ?? "";
        const existingTeamId = existing.team ? String(existing.team) : "";
        if (String(requestedTeamId) !== existingTeamId || req.body?.teamName) {
          return res.status(403).json({ message: "Only an admin or manager can assign tasks to teams" });
        }
      }
      if (data.project !== undefined) {
        const existingProjectId = existing.project ? String(existing.project._id ?? existing.project) : "";
        if (String(data.project ?? "") !== existingProjectId) {
          return res.status(403).json({ message: "Only an admin or manager can change a task's project" });
        }
        delete data.project;
      }
    }

    if (data.assignedTo !== undefined) {
      const problem = await checkAssignees(data.assignedTo);
      if (problem) return res.status(problem.code).json({ message: problem.message });
    }

    if (data.project !== undefined) {
      const projectResult = await resolveProjectForTask(data.project);
      if (projectResult.error)
        return res.status(projectResult.error.code).json({ message: projectResult.error.message });
      if (!projectResult.skipped) data.project = projectResult.project;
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
      if (effectiveAssignees.length < Math.max(2, MIN_TEAM_MEMBERS)) {
        data.team = null;
      } else if (data.assignedTo !== undefined) {
        await Team.findByIdAndUpdate(existing.team, {
          $addToSet: { members: { $each: effectiveAssignees } },
        });
      }
    }

    if (Object.keys(data).length === 0)
      return res.status(400).json({ message: "No valid fields to update" });

    const previousStatus = existing.status;
    const previousPriority = existing.priority;
    const previousDueDate = existing.dueDate ? String(existing.dueDate).slice(0, 10) : "";
    const previousAssignees = (existing.assignedTo || []).map((p) => String(p?._id ?? p));

    const task = await Task.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    }).populate(POPULATE);

    const changes = [];
    let activityType = "task_updated";
    if (data.status && data.status !== previousStatus) {
      changes.push(`status changed to ${data.status}`);
      activityType = "task_status_changed";
    }
    if (data.priority && data.priority !== previousPriority) {
      changes.push(`priority changed to ${data.priority}`);
      if (activityType === "task_updated") activityType = "task_priority_changed";
    }
    const nextDueDate = task.dueDate ? String(task.dueDate).slice(0, 10) : "";
    if (data.dueDate && nextDueDate !== previousDueDate) {
      changes.push(`due date changed to ${nextDueDate}`);
      if (activityType === "task_updated") activityType = "task_due_date_changed";
    }
    if (data.assignedTo) {
      const nextAssignees = (task.assignedTo || []).map((p) => String(p?._id ?? p));
      const added = nextAssignees.filter((id) => !previousAssignees.includes(id));
      if (added.length > 0) {
        changes.push("updated assignees");
        activityType = "task_assigned";
      }
    }

    const recipientIds = await getTaskRecipientIds(task, previousAssignees);
    await recordAndEmitActivity({
      type: activityType,
      category: "task",
      message:
        changes.length > 0
          ? `Task "${task.title}": ${changes.join(", ")}`
          : `Updated task "${task.title}"`,
      performedBy: req.userId,
      targetTeam: task.team?._id ?? task.team,
      targetProject: task.project?._id ?? task.project,
      targetTask: task._id,
      recipientIds,
      broadcastAdmins: true,
    });

    res.json(task);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/tasks/:id/comments   body: { text }
export const addTaskComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body ?? {};
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid task ID" });
    if (typeof text !== "string" || !text.trim())
      return res.status(400).json({ message: "Comment text is required" });
    if (text.trim().length > 1000)
      return res.status(400).json({ message: "Comment must be at most 1000 characters" });

    const task = await Task.findById(id).populate("project", "manager");
    if (!task) return res.status(404).json({ message: "Task not found" });

    let permitted = canViewTask(req, task);
    if (!permitted && isManager(req) && task.project) {
      if (String(task.project.manager) === String(req.userId)) permitted = true;
    }
    if (!permitted)
      return res.status(403).json({ message: "You do not have permission to comment on this task" });

    task.comments.push({ text: text.trim(), author: req.userId });
    await task.save();
    await task.populate(POPULATE);

    const recipientIds = await getTaskRecipientIds(task);
    await recordAndEmitActivity({
      type: "task_comment",
      category: "comment",
      message: `Commented on task "${task.title}": "${text.trim().slice(0, 80)}"`,
      performedBy: req.userId,
      targetTeam: task.team?._id ?? task.team,
      targetProject: task.project?._id ?? task.project,
      targetTask: task._id,
      recipientIds,
      broadcastAdmins: true,
      extraEvent: {
        name: "task:comment",
        data: { taskId: String(task._id), comments: task.comments },
      },
    });

    res.status(201).json(task);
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
