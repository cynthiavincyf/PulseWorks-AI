import Activity from "../models/Activity.js";
import Team from "../models/Team.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

const POPULATE = [
  { path: "performedBy", select: "name email role profileImage" },
  { path: "targetUser", select: "name email role" },
  { path: "targetTeam", select: "name" },
  { path: "targetProject", select: "name status" },
  { path: "targetTask", select: "title status priority" },
];

const parseLimit = (raw, fallback = 20, max = 50) => {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
};

// GET /api/activities?limit=20
// Returns recent activities scoped to the authenticated user's role.
export const getActivities = async (req, res) => {
  try {
    const limit = parseLimit(req.query.limit, 20);
    let filter = {};

    if (req.userRole !== "admin") {
      const myTeams = await Team.find({
        $or: [{ members: req.userId }, { leader: req.userId }],
      }).select("_id");
      const myTeamIds = myTeams.map((t) => t._id);

      filter = {
        $or: [
          { performedBy: req.userId },
          { targetUser: req.userId },
          { recipients: req.userId },
          ...(myTeamIds.length ? [{ targetTeam: { $in: myTeamIds } }] : []),
        ],
      };
    }

    const activities = await Activity.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json(activities);
  } catch (err) {
    console.error("Error loading activities:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// GET /api/notifications?limit=25
// Returns user-specific notifications and unread count.
export const getNotifications = async (req, res) => {
  try {
    const limit = parseLimit(req.query.limit, 25);
    const uid = String(req.userId);

    const [items, unreadCount] = await Promise.all([
      Activity.find({ recipients: req.userId })
        .populate(POPULATE)
        .sort({ createdAt: -1 })
        .limit(limit),
      Activity.countDocuments({
        recipients: req.userId,
        readBy: { $ne: req.userId },
      }),
    ]);

    const notifications = items.map((item) => {
      const json = item.toJSON();
      const readIds = (json.readBy || []).map((id) => String(id));
      return {
        ...json,
        unread: !readIds.includes(uid),
      };
    });

    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error("Error loading notifications:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// PUT /api/notifications/:id/read
export const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid notification ID" });

    const activity = await Activity.findOneAndUpdate(
      { _id: id, recipients: req.userId },
      { $addToSet: { readBy: req.userId } },
      { new: true }
    );
    if (!activity) return res.status(404).json({ message: "Notification not found" });

    res.json({ message: "Notification marked as read", id: activity._id });
  } catch (err) {
    console.error("Error marking notification read:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// PUT /api/notifications/read-all
export const markAllNotificationsRead = async (req, res) => {
  try {
    await Activity.updateMany(
      { recipients: req.userId, readBy: { $ne: req.userId } },
      { $addToSet: { readBy: req.userId } }
    );
    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    console.error("Error marking all notifications read:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};
