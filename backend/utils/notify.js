import Activity from "../models/Activity.js";
import Project from "../models/Project.js";
import Team from "../models/Team.js";
import User from "../models/User.js";
import { getIO } from "../config/socket.js";

const toId = (v) => (v ? String(v._id ?? v) : null);

export const uniqueIds = (ids = []) => [
  ...new Set(ids.map((id) => toId(id)).filter(Boolean)),
];

export async function getActiveAdminIds(excludeUserId) {
  const admins = await User.find({
    role: "admin",
    isActive: { $ne: false },
  }).select("_id");
  const exclude = toId(excludeUserId);
  return admins.map((a) => String(a._id)).filter((id) => id !== exclude);
}

export async function getTeamRecipientIds(teamOrId, extraIds = []) {
  const team =
    typeof teamOrId === "object" && teamOrId?.members
      ? teamOrId
      : teamOrId
        ? await Team.findById(teamOrId).select("members leader")
        : null;
  if (!team) return uniqueIds(extraIds);
  return uniqueIds([...(team.members || []), team.leader, ...extraIds]);
}

export async function getProjectRecipientIds(projectOrId, extraIds = []) {
  const project =
    typeof projectOrId === "object" && projectOrId?.teams
      ? projectOrId
      : projectOrId
        ? await Project.findById(projectOrId).select("manager createdBy teams")
        : null;
  if (!project) return uniqueIds(extraIds);

  const teamDocs = project.teams?.length
    ? await Team.find({ _id: { $in: project.teams } }).select("members leader")
    : [];
  const teamMemberIds = teamDocs.flatMap((t) => [...(t.members || []), t.leader]);

  return uniqueIds([project.manager, project.createdBy, ...teamMemberIds, ...extraIds]);
}

export async function getTaskRecipientIds(task, extraIds = []) {
  if (!task) return uniqueIds(extraIds);
  const base = [...(task.assignedTo || []), task.createdBy, ...extraIds];
  if (task.team) {
    const teamIds = await getTeamRecipientIds(task.team);
    base.push(...teamIds);
  }
  if (task.project) {
    const proj = await Project.findById(task.project).select("manager");
    if (proj?.manager) base.push(proj.manager);
  }
  return uniqueIds(base);
}

const POPULATE = [
  { path: "performedBy", select: "name email role profileImage" },
  { path: "targetUser", select: "name email role" },
  { path: "targetTeam", select: "name" },
  { path: "targetProject", select: "name status" },
  { path: "targetTask", select: "title status priority" },
];

/**
 * Stores an Activity record in MongoDB and broadcasts real-time notifications
 * via Socket.IO without duplicates.
 */
export async function recordAndEmitActivity({
  type,
  category,
  message,
  performedBy,
  targetUser = null,
  targetTeam = null,
  targetProject = null,
  targetTask = null,
  recipientIds = [],
  includeActorInNotification = false,
  broadcastAdmins = false,
  extraEvent = null,
}) {
  try {
    const actorId = toId(performedBy);
    let recipients = uniqueIds(recipientIds);
    if (!includeActorInNotification && actorId) {
      recipients = recipients.filter((id) => id !== actorId);
    }

    const activity = await Activity.create({
      type,
      category,
      message,
      performedBy: actorId,
      targetUser: toId(targetUser),
      targetTeam: toId(targetTeam),
      targetProject: toId(targetProject),
      targetTask: toId(targetTask),
      recipients,
    });

    await activity.populate(POPULATE);
    const payload = activity.toJSON();

    const io = getIO();
    if (!io) return payload;

    // Emit targeted notifications to each unique recipient's personal user room (never duplicated)
    for (const rid of recipients) {
      io.to(`user:${rid}`).emit("notification:new", {
        ...payload,
        unread: true,
      });
    }

    // Emit live activity feed updates to relevant viewers (actor + recipients + optionally admins)
    const feedTargets = new Set(recipients);
    if (actorId) feedTargets.add(actorId);
    if (broadcastAdmins) {
      const adminIds = await getActiveAdminIds();
      adminIds.forEach((id) => feedTargets.add(id));
    }

    for (const uid of feedTargets) {
      io.to(`user:${uid}`).emit("activity:new", payload);
      if (extraEvent) {
        io.to(`user:${uid}`).emit(extraEvent.name, extraEvent.data);
      }
    }

    return payload;
  } catch (err) {
    console.error("Failed to record/emit activity:", err);
    return null;
  }
}
