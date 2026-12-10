import Project, { PROJECT_STATUSES } from "../models/Project.js";
import Task from "../models/Task.js";
import Team from "../models/Team.js";
import User from "../models/User.js";
import { getProjectRecipientIds, recordAndEmitActivity } from "../utils/notify.js";
import { allPlainText, escapeRegex, pageInfo, parsePagination } from "../utils/query.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
const POPULATE = [
  { path: "manager", select: "name email role profileImage" },
  { path: "teams", select: "name members leader" },
];

const handleError = (err, res) => {
  if (err.name === "ValidationError")
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === "CastError")
    return res.status(400).json({ message: `Invalid ${err.path}` });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};

const normalizeTeamIds = (value) => {
  if (value === undefined) return undefined;
  const list = Array.isArray(value) ? value : [value];
  if (!list.every((id) => typeof id === "string")) return null;
  return [...new Set(list.filter(Boolean))];
};

async function attachProgress(projects) {
  if (projects.length === 0) return [];
  const projectIds = projects.map((p) => p._id);
  const stats = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: "$project",
        taskCount: { $sum: 1 },
        completedTaskCount: {
          $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
        },
      },
    },
  ]);

  const byProject = new Map(stats.map((s) => [String(s._id), s]));
  return projects.map((proj) => {
    const s = byProject.get(String(proj._id));
    const taskCount = s?.taskCount ?? 0;
    const completedTaskCount = s?.completedTaskCount ?? 0;
    const progress = taskCount > 0 ? Math.round((completedTaskCount / taskCount) * 100) : 0;
    return {
      ...proj.toJSON(),
      taskCount,
      completedTaskCount,
      progress,
    };
  });
}

async function buildRoleVisibilityFilter(req) {
  if (req.userRole === "admin") return {};

  const myTeams = await Team.find({
    $or: [{ members: req.userId }, { leader: req.userId }],
  }).select("_id");
  const myTeamIds = myTeams.map((t) => t._id);

  if (req.userRole === "manager") {
    return {
      $or: [
        { manager: req.userId },
        { createdBy: req.userId },
        ...(myTeamIds.length ? [{ teams: { $in: myTeamIds } }] : []),
      ],
    };
  }

  // Employee: projects linked to their teams or tasks assigned to them
  const myTaskProjectIds = await Task.distinct("project", {
    assignedTo: req.userId,
    project: { $ne: null },
  });

  return {
    $or: [
      ...(myTeamIds.length ? [{ teams: { $in: myTeamIds } }] : []),
      ...(myTaskProjectIds.length ? [{ _id: { $in: myTaskProjectIds } }] : []),
    ],
  };
}

// GET /api/projects
export const getProjects = async (req, res) => {
  try {
    const { search, status, manager } = req.query;
    if (!allPlainText({ search, status, manager }))
      return res.status(400).json({ message: "Invalid filter" });

    const roleFilter = await buildRoleVisibilityFilter(req);
    const clauses = [roleFilter];

    if (status) {
      if (!PROJECT_STATUSES.includes(status))
        return res.status(400).json({ message: "Invalid project status filter" });
      clauses.push({ status });
    }
    if (manager) {
      if (!isValidId(manager)) return res.status(400).json({ message: "Invalid manager ID" });
      clauses.push({ manager });
    }
    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), "i");
      clauses.push({ $or: [{ name: pattern }, { description: pattern }] });
    }

    const filter = clauses.length === 1 ? clauses[0] : { $and: clauses };

    if (req.query.page === undefined && req.query.limit === undefined) {
      const projects = await Project.find(filter).populate(POPULATE).sort({ createdAt: -1 });
      return res.json(await attachProgress(projects));
    }

    const paging = parsePagination(req.query);
    if (paging.error) return res.status(400).json({ message: paging.error });

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate(POPULATE)
        .sort({ createdAt: -1 })
        .skip(paging.skip)
        .limit(paging.limit),
      Project.countDocuments(filter),
    ]);

    res.json({
      data: await attachProgress(projects),
      ...pageInfo(total, paging.page, paging.limit),
    });
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/projects/:id
export const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid project ID" });

    const roleFilter = await buildRoleVisibilityFilter(req);
    const project = await Project.findOne({ $and: [{ _id: id }, roleFilter] }).populate(POPULATE);
    if (!project) {
      const exists = await Project.exists({ _id: id });
      return res
        .status(exists ? 403 : 404)
        .json({ message: exists ? "You do not have access to this project" : "Project not found" });
    }

    const [enriched] = await attachProgress([project]);
    const tasks = await Task.find({ project: id })
      .populate([
        { path: "assignedTo", select: "name email" },
        { path: "team", select: "name" },
      ])
      .sort({ createdAt: -1 });

    res.json({ ...enriched, tasks });
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/projects (admin or manager)
export const createProject = async (req, res) => {
  try {
    const { name, description = "", startDate, endDate, status = "Planning", managerId, teamIds } =
      req.body ?? {};

    const effectiveManager = req.userRole === "admin" && managerId ? managerId : managerId || String(req.userId);
    if (!isValidId(effectiveManager))
      return res.status(400).json({ message: "Invalid project manager ID" });

    const managerUser = await User.findById(effectiveManager).select("role isActive");
    if (!managerUser || managerUser.isActive === false)
      return res.status(404).json({ message: "Project manager not found or inactive" });
    if (!["admin", "manager"].includes(managerUser.role))
      return res.status(400).json({ message: "Project manager must have admin or manager role" });

    const normalizedTeams = normalizeTeamIds(teamIds) ?? [];
    if (normalizedTeams === null || !normalizedTeams.every(isValidId))
      return res.status(400).json({ message: "Invalid team ID list" });
    if (normalizedTeams.length > 0) {
      const foundTeams = await Team.countDocuments({ _id: { $in: normalizedTeams } });
      if (foundTeams !== normalizedTeams.length)
        return res.status(404).json({ message: "One or more selected teams were not found" });
    }

    const project = await Project.create({
      name,
      description,
      startDate,
      endDate,
      status,
      manager: effectiveManager,
      teams: normalizedTeams,
      createdBy: req.userId,
    });

    await project.populate(POPULATE);
    const [enriched] = await attachProgress([project]);

    const recipientIds = await getProjectRecipientIds(project);
    await recordAndEmitActivity({
      type: "project_created",
      category: "project",
      message: `Created project "${project.name}" (${project.status})`,
      performedBy: req.userId,
      targetProject: project._id,
      recipientIds,
      broadcastAdmins: true,
    });

    res.status(201).json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/projects/:id (admin or assigned manager)
export const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid project ID" });

    const existing = await Project.findById(id);
    if (!existing) return res.status(404).json({ message: "Project not found" });

    if (
      req.userRole !== "admin" &&
      String(existing.manager) !== String(req.userId) &&
      String(existing.createdBy) !== String(req.userId)
    ) {
      return res.status(403).json({ message: "You do not have permission to update this project" });
    }

    const { name, description, startDate, endDate, status, managerId, teamIds } = req.body ?? {};
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (startDate !== undefined) updates.startDate = startDate;
    if (endDate !== undefined) updates.endDate = endDate;
    if (status !== undefined) updates.status = status;

    if (managerId !== undefined) {
      if (!isValidId(managerId)) return res.status(400).json({ message: "Invalid project manager ID" });
      const managerUser = await User.findById(managerId).select("role isActive");
      if (!managerUser || managerUser.isActive === false)
        return res.status(404).json({ message: "Project manager not found or inactive" });
      if (!["admin", "manager"].includes(managerUser.role))
        return res.status(400).json({ message: "Project manager must have admin or manager role" });
      updates.manager = managerId;
    }

    if (teamIds !== undefined) {
      const normalizedTeams = normalizeTeamIds(teamIds);
      if (normalizedTeams === null || !normalizedTeams.every(isValidId))
        return res.status(400).json({ message: "Invalid team ID list" });
      if (normalizedTeams.length > 0) {
        const foundTeams = await Team.countDocuments({ _id: { $in: normalizedTeams } });
        if (foundTeams !== normalizedTeams.length)
          return res.status(404).json({ message: "One or more selected teams were not found" });
      }
      updates.teams = normalizedTeams;
    }

    const previousStatus = existing.status;
    existing.set(updates);
    await existing.save();
    await existing.populate(POPULATE);
    const [enriched] = await attachProgress([existing]);

    const statusChanged = status !== undefined && status !== previousStatus;
    const recipientIds = await getProjectRecipientIds(existing);
    await recordAndEmitActivity({
      type: statusChanged ? "project_status_changed" : "project_updated",
      category: "project",
      message: statusChanged
        ? `Project "${existing.name}" status changed from ${previousStatus} to ${existing.status}`
        : `Updated project "${existing.name}"`,
      performedBy: req.userId,
      targetProject: existing._id,
      recipientIds,
      broadcastAdmins: true,
    });

    res.json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// DELETE /api/projects/:id (admin only)
export const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid project ID" });

    const project = await Project.findByIdAndDelete(id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    await Task.updateMany({ project: id }, { project: null });
    res.json({ message: "Project deleted", project });
  } catch (err) {
    handleError(err, res);
  }
};
