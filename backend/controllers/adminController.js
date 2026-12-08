import Task, { STATUSES } from "../models/Task.js";
import User, { ROLES } from "../models/User.js";

const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

// GET /api/admin/stats   (admin only)
// Numbers for the admin dashboard.
export const getStats = async (req, res) => {
  try {
    const [totalUsers, admins, totalTasks, byStatus, overdue] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "admin" }),
      Task.countDocuments(),
      Task.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Task.countDocuments({ status: { $ne: "Completed" }, dueDate: { $lt: new Date() } }),
    ]);

    // Make sure every status appears, even with a count of 0
    const tasksByStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    byStatus.forEach(({ _id, count }) => {
      if (_id in tasksByStatus) tasksByStatus[_id] = count;
    });

    res.json({
      users: { total: totalUsers, admins },
      tasks: { total: totalTasks, byStatus: tasksByStatus, overdue },
    });
  } catch (err) {
    console.error("Error loading admin stats:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

// PUT /api/admin/users/:id/role   (admin only)
// Body: { "role": "user" | "manager" | "admin" }
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body || {};

    if (!isValidId(id)) return res.status(400).json({ message: "Invalid user ID" });
    if (typeof role !== "string" || !ROLES.includes(role))
      return res.status(400).json({ message: `Role must be one of: ${ROLES.join(", ")}` });

    // Stops an admin from locking themselves out by mistake
    if (String(req.userId) === id)
      return res.status(400).json({ message: "You cannot change your own role" });

    const user = await User.findByIdAndUpdate(id, { role }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (err) {
    console.error("Error updating role:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};