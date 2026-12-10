import Project from "../models/Project.js";
import Task, { STATUSES } from "../models/Task.js";
import Team from "../models/Team.js";
import User from "../models/User.js";

// GET /api/dashboard
// Returns dynamic, role-based metrics for Admin, Manager, and Employee.
export const getDashboardSummary = async (req, res) => {
  try {
    const role = req.userRole;
    const userId = req.userId;

    // 1. User metrics (admin sees all users; manager sees employees; employee sees active teammates count)
    let userStats;
    if (role === "admin") {
      const [total, active] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: { $ne: false } }),
      ]);
      userStats = { total, active };
    } else if (role === "manager") {
      const [total, active] = await Promise.all([
        User.countDocuments({ role: "employee" }),
        User.countDocuments({ role: "employee", isActive: { $ne: false } }),
      ]);
      userStats = { total, active };
    } else {
      const active = await User.countDocuments({ isActive: { $ne: false } });
      userStats = { total: active, active };
    }

    // 2. Team & Project scope by role
    const teamFilter =
      role === "employee" ? { $or: [{ members: userId }, { leader: userId }] } : {};
    const myTeams = await Team.find(teamFilter).select("_id");
    const myTeamIds = myTeams.map((t) => t._id);

    let projectFilter = {};
    if (role === "manager") {
      projectFilter = {
        $or: [
          { manager: userId },
          { createdBy: userId },
          ...(myTeamIds.length ? [{ teams: { $in: myTeamIds } }] : []),
        ],
      };
    } else if (role === "employee") {
      const myTaskProjectIds = await Task.distinct("project", {
        assignedTo: userId,
        project: { $ne: null },
      });
      projectFilter = {
        $or: [
          ...(myTeamIds.length ? [{ teams: { $in: myTeamIds } }] : []),
          ...(myTaskProjectIds.length ? [{ _id: { $in: myTaskProjectIds } }] : []),
        ],
      };
    }

    const projects = await Project.find(projectFilter)
      .populate("manager", "name email")
      .sort({ createdAt: -1 });
    const projectIds = projects.map((p) => p._id);

    // 3. Task scope by role
    let taskFilter = {};
    if (role === "manager") {
      taskFilter = {
        $or: [
          { assignedTo: userId },
          { createdBy: userId },
          ...(projectIds.length ? [{ project: { $in: projectIds } }] : []),
        ],
      };
    } else if (role === "employee") {
      taskFilter = { $or: [{ assignedTo: userId }, { createdBy: userId }] };
    }

    const now = new Date();
    const [tasks, byStatusAgg, projectTaskStats, assignedCount, overdueCount] = await Promise.all([
      Task.find(taskFilter)
        .populate([
          { path: "assignedTo", select: "name email" },
          { path: "team", select: "name" },
          { path: "project", select: "name status" },
        ])
        .sort({ createdAt: -1 })
        .limit(10),
      Task.aggregate([
        { $match: taskFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      projectIds.length > 0
        ? Task.aggregate([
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
          ])
        : [],
      Task.countDocuments({ ...taskFilter, assignedTo: userId }),
      Task.countDocuments({
        ...taskFilter,
        status: { $ne: "Completed" },
        dueDate: { $lt: now },
      }),
    ]);

    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    let totalTasks = 0;
    byStatusAgg.forEach(({ _id, count }) => {
      if (_id in byStatus) byStatus[_id] = count;
      totalTasks += count;
    });

    const statsMap = new Map(projectTaskStats.map((s) => [String(s._id), s]));
    const projectProgress = projects.map((proj) => {
      const s = statsMap.get(String(proj._id));
      const taskCount = s?.taskCount ?? 0;
      const completedTaskCount = s?.completedTaskCount ?? 0;
      const progress = taskCount > 0 ? Math.round((completedTaskCount / taskCount) * 100) : 0;
      return {
        _id: proj._id,
        name: proj.name,
        status: proj.status,
        startDate: proj.startDate,
        endDate: proj.endDate,
        manager: proj.manager,
        taskCount,
        completedTaskCount,
        progress,
      };
    });

    const activeProjects = projects.filter((p) => p.status === "Active").length;
    const completedProjects = projects.filter((p) => p.status === "Completed").length;

    res.json({
      role,
      users: userStats,
      teams: { total: myTeams.length },
      projects: {
        total: projects.length,
        active: activeProjects,
        completed: completedProjects,
        list: projectProgress,
      },
      tasks: {
        total: totalTasks,
        assigned: assignedCount,
        overdue: overdueCount,
        byStatus,
        recent: tasks,
      },
    });
  } catch (err) {
    console.error("Dashboard summary error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};
