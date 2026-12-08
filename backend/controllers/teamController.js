import Task from "../models/Task.js";
import Team, { MIN_TEAM_MEMBERS } from "../models/Team.js";
import User from "../models/User.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MEMBER_POPULATE = { path: "members", select: "name email role profileImage" };
const TASK_POPULATE = { path: "assignedTo", select: "name email" };

const handleError = (err, res) => {
  if (err.code === 11000)
    return res.status(409).json({ message: "A team with that name already exists" });
  if (err.name === "ValidationError")
    return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === "CastError")
    return res.status(400).json({ message: `Invalid ${err.path}` });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};

const normalizeIds = (value) => {
  if (value === undefined) return undefined;
  const list = Array.isArray(value) ? value : [value];
  if (!list.every((item) => typeof item === "string")) return null;
  return [...new Set(list.filter(Boolean))];
};

async function validateMembers(ids) {
  if (!Array.isArray(ids) || ids.length < MIN_TEAM_MEMBERS) {
    return { code: 400, message: "A team must include at least two employees" };
  }
  if (!ids.every(isValidId)) {
    return { code: 400, message: "Invalid employee ID in team members" };
  }
  const count = await User.countDocuments({
    _id: { $in: ids },
    role: { $in: ["employee", "manager"] },
  });
  if (count !== ids.length) {
    return { code: 404, message: "One or more selected employees were not found" };
  }
  return null;
}

async function attachTasksToTeams(teams) {
  if (teams.length === 0) return [];
  const teamIds = teams.map((t) => t._id);
  const tasks = await Task.find({ team: { $in: teamIds } })
    .select("title status priority dueDate assignedTo team")
    .populate(TASK_POPULATE)
    .sort({ createdAt: -1 });

  const byTeam = new Map();
  for (const task of tasks) {
    const key = String(task.team);
    if (!byTeam.has(key)) byTeam.set(key, []);
    byTeam.get(key).push(task);
  }

  return teams.map((team) => ({
    ...team.toJSON(),
    tasks: byTeam.get(String(team._id)) || [],
  }));
}

// GET /api/teams (admin & manager view all teams; employee views teams they belong to)
export const getTeams = async (req, res) => {
  try {
    const filter = req.userRole === "employee" ? { members: req.userId } : {};
    const teams = await Team.find(filter).populate(MEMBER_POPULATE).sort({ createdAt: -1 });
    res.json(await attachTasksToTeams(teams));
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/teams (admin only)
export const createTeam = async (req, res) => {
  try {
    const { name, description = "", memberIds, taskId, taskIds } = req.body ?? {};
    if (typeof name !== "string" || !name.trim())
      return res.status(400).json({ message: "Team name is required" });
    if (typeof description !== "string")
      return res.status(400).json({ message: "Description must be text" });

    const existingName = await Team.findOne({
      name: new RegExp(`^${escapeRegex(name.trim())}$`, "i"),
    });
    if (existingName)
      return res.status(409).json({ message: "A team with that name already exists" });

    const rawTaskIds = taskIds !== undefined ? taskIds : taskId ? [taskId] : [];
    const normalizedTaskIds = normalizeIds(rawTaskIds);
    if (normalizedTaskIds === null)
      return res.status(400).json({ message: "Invalid task ID list" });
    if (!normalizedTaskIds.every(isValidId))
      return res.status(400).json({ message: "Invalid task ID" });

    let mergedMembers = normalizeIds(memberIds) ?? [];
    if (mergedMembers === null)
      return res.status(400).json({ message: "Invalid member ID list" });

    if (normalizedTaskIds.length > 0) {
      const tasks = await Task.find({ _id: { $in: normalizedTaskIds } });
      if (tasks.length !== normalizedTaskIds.length)
        return res.status(404).json({ message: "One or more selected tasks were not found" });

      for (const t of tasks) {
        const assignees = Array.isArray(t.assignedTo) ? t.assignedTo : [];
        if (assignees.length < MIN_TEAM_MEMBERS) {
          return res.status(400).json({
            message: `Task "${t.title}" must be assigned to at least two employees to form a team`,
          });
        }
        assignees.forEach((id) => mergedMembers.push(String(id)));
      }
      mergedMembers = [...new Set(mergedMembers)];
    }

    const memberError = await validateMembers(mergedMembers);
    if (memberError) return res.status(memberError.code).json({ message: memberError.message });

    const team = await Team.create({
      name: name.trim(),
      description: description.trim(),
      members: mergedMembers,
      createdBy: req.userId,
    });

    if (normalizedTaskIds.length > 0) {
      await Task.updateMany({ _id: { $in: normalizedTaskIds } }, { team: team._id });
    }

    await team.populate(MEMBER_POPULATE);
    const [enriched] = await attachTasksToTeams([team]);
    res.status(201).json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/teams/:id (admin only)
export const updateTeam = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid team ID" });

    const existing = await Team.findById(id);
    if (!existing) return res.status(404).json({ message: "Team not found" });

    const { name, description, memberIds, taskIds } = req.body ?? {};
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim())
        return res.status(400).json({ message: "Team name is required" });
      const duplicate = await Team.findOne({
        _id: { $ne: id },
        name: new RegExp(`^${escapeRegex(name.trim())}$`, "i"),
      });
      if (duplicate)
        return res.status(409).json({ message: "A team with that name already exists" });
      updates.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string")
        return res.status(400).json({ message: "Description must be text" });
      updates.description = description.trim();
    }

    let nextMembers =
      memberIds !== undefined
        ? normalizeIds(memberIds)
        : existing.members.map((m) => String(m));
    if (nextMembers === null)
      return res.status(400).json({ message: "Invalid member ID list" });

    let normalizedTaskIds;
    if (taskIds !== undefined) {
      normalizedTaskIds = normalizeIds(taskIds);
      if (normalizedTaskIds === null || !normalizedTaskIds.every(isValidId))
        return res.status(400).json({ message: "Invalid task ID list" });

      if (normalizedTaskIds.length > 0) {
        const tasks = await Task.find({ _id: { $in: normalizedTaskIds } });
        if (tasks.length !== normalizedTaskIds.length)
          return res.status(404).json({ message: "One or more selected tasks were not found" });
        for (const t of tasks) {
          const assignees = Array.isArray(t.assignedTo) ? t.assignedTo : [];
          if (assignees.length < MIN_TEAM_MEMBERS) {
            return res.status(400).json({
              message: `Task "${t.title}" must be assigned to at least two employees`,
            });
          }
          assignees.forEach((person) => nextMembers.push(String(person)));
        }
        nextMembers = [...new Set(nextMembers)];
      }
    }

    if (memberIds !== undefined || taskIds !== undefined) {
      const memberError = await validateMembers(nextMembers);
      if (memberError) return res.status(memberError.code).json({ message: memberError.message });
      updates.members = nextMembers;
    }

    const updated = await Team.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate(MEMBER_POPULATE);

    if (normalizedTaskIds !== undefined) {
      await Task.updateMany(
        { team: id, _id: { $nin: normalizedTaskIds } },
        { team: null }
      );
      if (normalizedTaskIds.length > 0) {
        await Task.updateMany({ _id: { $in: normalizedTaskIds } }, { team: id });
      }
    }

    const [enriched] = await attachTasksToTeams([updated]);
    res.json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// DELETE /api/teams/:id (admin only)
export const deleteTeam = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid team ID" });

    const team = await Team.findByIdAndDelete(id);
    if (!team) return res.status(404).json({ message: "Team not found" });

    await Task.updateMany({ team: id }, { team: null });
    res.json({ message: "Team deleted", team });
  } catch (err) {
    handleError(err, res);
  }
};
