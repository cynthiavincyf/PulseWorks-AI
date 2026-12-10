import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Team, { MIN_TEAM_MEMBERS } from "../models/Team.js";
import User from "../models/User.js";
import { syncUserTeamRoom } from "../config/socket.js";
import { getTeamRecipientIds, recordAndEmitActivity } from "../utils/notify.js";
import { escapeRegex } from "../utils/query.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
const MEMBER_POPULATE = [
  { path: "leader", select: "name email role profileImage" },
  { path: "members", select: "name email role profileImage" },
];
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
  return list.filter(Boolean);
};

async function validateLeader(leaderId) {
  if (!leaderId) return null;
  if (!isValidId(leaderId)) return { code: 400, message: "Invalid team leader ID" };
  const user = await User.findById(leaderId).select("role isActive");
  if (!user || user.isActive === false) {
    return { code: 404, message: "Selected team leader was not found or is inactive" };
  }
  return null;
}

async function validateMembers(ids) {
  if (!Array.isArray(ids) || ids.length < MIN_TEAM_MEMBERS) {
    return { code: 400, message: "A team must include at least one member" };
  }
  if (new Set(ids).size !== ids.length) {
    return { code: 400, message: "Duplicate team membership is not allowed" };
  }
  if (!ids.every(isValidId)) {
    return { code: 400, message: "Invalid employee ID in team members" };
  }
  const count = await User.countDocuments({
    _id: { $in: ids },
    isActive: { $ne: false },
  });
  if (count !== ids.length) {
    return { code: 404, message: "One or more selected team members were not found or are inactive" };
  }
  return null;
}

async function enrichTeams(teams) {
  if (teams.length === 0) return [];
  const teamIds = teams.map((t) => t._id);
  const [tasks, projects] = await Promise.all([
    Task.find({ team: { $in: teamIds } })
      .select("title status priority dueDate assignedTo team")
      .populate(TASK_POPULATE)
      .sort({ createdAt: -1 }),
    Project.find({ teams: { $in: teamIds } })
      .select("name status startDate endDate teams")
      .sort({ createdAt: -1 }),
  ]);

  const tasksByTeam = new Map();
  for (const task of tasks) {
    const key = String(task.team);
    if (!tasksByTeam.has(key)) tasksByTeam.set(key, []);
    tasksByTeam.get(key).push(task);
  }

  const projectsByTeam = new Map();
  for (const project of projects) {
    for (const tid of project.teams || []) {
      const key = String(tid);
      if (!projectsByTeam.has(key)) projectsByTeam.set(key, []);
      projectsByTeam.get(key).push({
        _id: project._id,
        name: project.name,
        status: project.status,
      });
    }
  }

  return teams.map((team) => ({
    ...team.toJSON(),
    tasks: tasksByTeam.get(String(team._id)) || [],
    projects: projectsByTeam.get(String(team._id)) || [],
  }));
}

// GET /api/teams
export const getTeams = async (req, res) => {
  try {
    const filter = {};
    if (req.userRole === "employee") {
      filter.$or = [{ members: req.userId }, { leader: req.userId }];
    }
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const pattern = new RegExp(escapeRegex(req.query.search.trim()), "i");
      filter.name = pattern;
    }

    const teams = await Team.find(filter).populate(MEMBER_POPULATE).sort({ createdAt: -1 });
    res.json(await enrichTeams(teams));
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/teams/:id
export const getTeamById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid team ID" });

    const team = await Team.findById(id).populate(MEMBER_POPULATE);
    if (!team) return res.status(404).json({ message: "Team not found" });

    if (req.userRole === "employee") {
      const uid = String(req.userId);
      const isMember = (team.members || []).some((m) => String(m?._id ?? m) === uid);
      const isLeader = team.leader && String(team.leader?._id ?? team.leader) === uid;
      if (!isMember && !isLeader) {
        return res.status(403).json({ message: "You do not have access to this team" });
      }
    }

    const [enriched] = await enrichTeams([team]);
    res.json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/teams (admin or manager)
export const createTeam = async (req, res) => {
  try {
    const { name, description = "", leaderId, memberIds, taskId, taskIds } = req.body ?? {};
    if (typeof name !== "string" || !name.trim())
      return res.status(400).json({ message: "Team name is required" });
    if (typeof description !== "string")
      return res.status(400).json({ message: "Description must be text" });

    const existingName = await Team.findOne({
      name: new RegExp(`^${escapeRegex(name.trim())}$`, "i"),
    });
    if (existingName)
      return res.status(409).json({ message: "A team with that name already exists" });

    const leaderError = await validateLeader(leaderId);
    if (leaderError) return res.status(leaderError.code).json({ message: leaderError.message });

    const rawTaskIds = taskIds !== undefined ? taskIds : taskId ? [taskId] : [];
    const normalizedTaskIds = normalizeIds(rawTaskIds);
    if (normalizedTaskIds === null || !normalizedTaskIds.every(isValidId))
      return res.status(400).json({ message: "Invalid task ID list" });

    const rawMembers = normalizeIds(memberIds) ?? [];
    if (rawMembers === null)
      return res.status(400).json({ message: "Invalid member ID list" });

    // Prevent explicit duplicate entries in submitted memberIds
    if (new Set(rawMembers).size !== rawMembers.length) {
      return res.status(400).json({ message: "Duplicate team membership is not allowed" });
    }

    let mergedMembers = [...rawMembers];
    if (normalizedTaskIds.length > 0) {
      const tasks = await Task.find({ _id: { $in: normalizedTaskIds } });
      if (tasks.length !== normalizedTaskIds.length)
        return res.status(404).json({ message: "One or more selected tasks were not found" });

      for (const t of tasks) {
        (t.assignedTo || []).forEach((id) => mergedMembers.push(String(id)));
      }
      mergedMembers = [...new Set(mergedMembers)];
    }

    if (leaderId && !mergedMembers.includes(String(leaderId))) {
      mergedMembers.push(String(leaderId));
    }

    const memberError = await validateMembers(mergedMembers);
    if (memberError) return res.status(memberError.code).json({ message: memberError.message });

    const team = await Team.create({
      name: name.trim(),
      description: description.trim(),
      leader: leaderId || null,
      members: mergedMembers,
      createdBy: req.userId,
    });

    if (normalizedTaskIds.length > 0) {
      await Task.updateMany({ _id: { $in: normalizedTaskIds } }, { team: team._id });
    }

    await team.populate(MEMBER_POPULATE);
    const [enriched] = await enrichTeams([team]);

    for (const mid of mergedMembers) {
      await syncUserTeamRoom(mid, team._id, "join");
    }
    const recipientIds = await getTeamRecipientIds(team);
    await recordAndEmitActivity({
      type: "team_created",
      category: "team",
      message: `Created team "${team.name}" with ${mergedMembers.length} member(s)`,
      performedBy: req.userId,
      targetTeam: team._id,
      recipientIds,
      broadcastAdmins: true,
    });

    res.status(201).json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/teams/:id (admin or manager)
export const updateTeam = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid team ID" });

    const existing = await Team.findById(id);
    if (!existing) return res.status(404).json({ message: "Team not found" });

    const { name, description, leaderId, memberIds, taskIds } = req.body ?? {};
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

    if (leaderId !== undefined) {
      if (leaderId === "" || leaderId === null) {
        updates.leader = null;
      } else {
        const leaderError = await validateLeader(leaderId);
        if (leaderError) return res.status(leaderError.code).json({ message: leaderError.message });
        updates.leader = leaderId;
      }
    }

    let nextMembers =
      memberIds !== undefined
        ? normalizeIds(memberIds)
        : existing.members.map((m) => String(m));
    if (nextMembers === null)
      return res.status(400).json({ message: "Invalid member ID list" });
    if (memberIds !== undefined && new Set(nextMembers).size !== nextMembers.length) {
      return res.status(400).json({ message: "Duplicate team membership is not allowed" });
    }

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
          (t.assignedTo || []).forEach((person) => nextMembers.push(String(person)));
        }
        nextMembers = [...new Set(nextMembers)];
      }
    }

    const effectiveLeader = updates.leader !== undefined ? updates.leader : existing.leader;
    if (effectiveLeader && !nextMembers.includes(String(effectiveLeader))) {
      nextMembers.push(String(effectiveLeader));
    }

    if (memberIds !== undefined || taskIds !== undefined || effectiveLeader) {
      const memberError = await validateMembers(nextMembers);
      if (memberError) return res.status(memberError.code).json({ message: memberError.message });
      updates.members = nextMembers;
    }

    const updated = await Team.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate(MEMBER_POPULATE);

    if (normalizedTaskIds !== undefined) {
      await Task.updateMany({ team: id, _id: { $nin: normalizedTaskIds } }, { team: null });
      if (normalizedTaskIds.length > 0) {
        await Task.updateMany({ _id: { $in: normalizedTaskIds } }, { team: id });
      }
    }

    const [enriched] = await enrichTeams([updated]);

    if (updates.members) {
      const oldSet = new Set(existing.members.map((m) => String(m)));
      const newSet = new Set(updates.members.map((m) => String(m)));
      for (const m of newSet) if (!oldSet.has(m)) await syncUserTeamRoom(m, id, "join");
      for (const m of oldSet) if (!newSet.has(m)) await syncUserTeamRoom(m, id, "leave");
    }

    const recipientIds = await getTeamRecipientIds(updated, existing.members);
    await recordAndEmitActivity({
      type: "team_updated",
      category: "team",
      message: `Updated team "${updated.name}"`,
      performedBy: req.userId,
      targetTeam: updated._id,
      recipientIds,
      broadcastAdmins: true,
    });

    res.json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// POST /api/teams/:id/members   body: { userId }
export const addTeamMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body ?? {};
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid team ID" });
    if (!isValidId(userId)) return res.status(400).json({ message: "Invalid user ID" });

    const [team, user] = await Promise.all([
      Team.findById(id),
      User.findById(userId).select("name isActive"),
    ]);
    if (!team) return res.status(404).json({ message: "Team not found" });
    if (!user || user.isActive === false)
      return res.status(404).json({ message: "User not found or inactive" });

    if (team.members.some((m) => String(m) === userId)) {
      return res.status(409).json({ message: "User is already a member of this team" });
    }

    team.members.push(userId);
    await team.save();
    await team.populate(MEMBER_POPULATE);
    await syncUserTeamRoom(userId, team._id, "join");

    const recipientIds = await getTeamRecipientIds(team, [userId]);
    await recordAndEmitActivity({
      type: "team_member_added",
      category: "team",
      message: `Added ${user.name} to team "${team.name}"`,
      performedBy: req.userId,
      targetUser: userId,
      targetTeam: team._id,
      recipientIds,
      broadcastAdmins: true,
    });

    const [enriched] = await enrichTeams([team]);
    res.json(enriched);
  } catch (err) {
    handleError(err, res);
  }
};

// DELETE /api/teams/:id/members/:userId
export const removeTeamMember = async (req, res) => {
  try {
    const { id, userId } = req.params;
    if (!isValidId(id) || !isValidId(userId))
      return res.status(400).json({ message: "Invalid team or user ID" });

    const [team, removedUser] = await Promise.all([
      Team.findById(id),
      User.findById(userId).select("name"),
    ]);
    if (!team) return res.status(404).json({ message: "Team not found" });

    if (!team.members.some((m) => String(m) === userId)) {
      return res.status(404).json({ message: "User is not a member of this team" });
    }
    if (team.members.length - 1 < MIN_TEAM_MEMBERS) {
      return res.status(400).json({ message: "A team must keep at least one member" });
    }

    team.members = team.members.filter((m) => String(m) !== userId);
    if (team.leader && String(team.leader) === userId) {
      team.leader = null;
    }
    await team.save();
    await team.populate(MEMBER_POPULATE);
    await syncUserTeamRoom(userId, team._id, "leave");

    const recipientIds = await getTeamRecipientIds(team, [userId]);
    await recordAndEmitActivity({
      type: "team_member_removed",
      category: "team",
      message: `Removed ${removedUser?.name || "member"} from team "${team.name}"`,
      performedBy: req.userId,
      targetUser: userId,
      targetTeam: team._id,
      recipientIds,
      broadcastAdmins: true,
    });

    const [enriched] = await enrichTeams([team]);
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

    await Promise.all([
      Task.updateMany({ team: id }, { team: null }),
      Project.updateMany({ teams: id }, { $pull: { teams: id } }),
    ]);
    res.json({ message: "Team deleted", team });
  } catch (err) {
    handleError(err, res);
  }
};
