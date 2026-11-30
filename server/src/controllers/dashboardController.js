
import User from "../models/User.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import TimeLog from "../models/TimeLog.js";

export const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalEmployees,
      totalProjects,
      totalTasks,
      completedTasks,
      pendingTasks,
      employeeList,
      employeeTaskStats,
      employeeTimeStats,
      projectCosts,
      overallTimeStats,
      projects,
    ] = await Promise.all([
      User.countDocuments({ role: "employee", isActive: true }),
      Project.countDocuments(),
      Task.countDocuments(),
      Task.countDocuments({ status: "completed" }),
      Task.countDocuments({ status: { $ne: "completed" } }),

      User.find({ role: "employee", isActive: true })
        .select("name employeeId department")
        .lean(),

      Task.aggregate([
        {
          $group: {
            _id: "$assignedTo",
            totalTasks: { $sum: 1 },
            completedTasks: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
          },
        },
      ]),

      TimeLog.aggregate([
        {
          $match: {
            status: "stopped",
            isActive: false,
          },
        },
        {
          $group: {
            _id: "$employee",
            totalSeconds: { $sum: "$totalSeconds" },
            totalCost: { $sum: "$totalCost" },
            totalSessions: { $sum: 1 },
          },
        },
      ]),

      TimeLog.aggregate([
        {
          $match: {
            status: "stopped",
            isActive: false,
          },
        },
        {
          $group: {
            _id: "$project",
            totalSeconds: { $sum: "$totalSeconds" },
            totalCost: { $sum: "$totalCost" },
            totalSessions: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "projects",
            localField: "_id",
            foreignField: "_id",
            as: "project",
          },
        },
        { $unwind: "$project" },
        {
          $project: {
            _id: 0,
            projectId: "$project.projectId",
            projectName: "$project.name",
            totalSeconds: 1,
            totalHours: {
              $round: [{ $divide: ["$totalSeconds", 3600] }, 2],
            },
            totalCost: { $round: ["$totalCost", 2] },
            totalSessions: 1,
          },
        },
        { $sort: { totalCost: -1 } },
      ]),

      TimeLog.aggregate([
        {
          $match: {
            status: "stopped",
            isActive: false,
          },
        },
        {
          $group: {
            _id: null,
            totalSeconds: { $sum: "$totalSeconds" },
            totalCost: { $sum: "$totalCost" },
            totalSessions: { $sum: 1 },
          },
        },
      ]),

      Project.find()
        .select("projectId name status deadline progress")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const employeePerformance = employeeList.map((employee) => {
      const taskStats = employeeTaskStats.find(
        (item) => item._id.toString() === employee._id.toString()
      );

      const timeStats = employeeTimeStats.find(
        (item) => item._id.toString() === employee._id.toString()
      );

      const totalSeconds = timeStats?.totalSeconds || 0;

      return {
        employeeId: employee.employeeId,
        employeeName: employee.name,
        department: employee.department,
        totalTasks: taskStats?.totalTasks || 0,
        completedTasks: taskStats?.completedTasks || 0,
        totalHours: Number((totalSeconds / 3600).toFixed(2)),
        totalCost: Number((timeStats?.totalCost || 0).toFixed(2)),
        totalSessions: timeStats?.totalSessions || 0,
      };
    });

    const timeTotals = overallTimeStats[0] || {
      totalSeconds: 0,
      totalCost: 0,
      totalSessions: 0,
    };

    return res.status(200).json({
      success: true,
      dashboard: {
        overview: {
          totalEmployees,
          totalProjects,
          totalTasks,
          completedTasks,
          pendingTasks,
        },
        timeTracking: {
          totalHours: Number((timeTotals.totalSeconds / 3600).toFixed(2)),
          totalCost: Number(timeTotals.totalCost.toFixed(2)),
          totalSessions: timeTotals.totalSessions,
        },
        employeePerformance,
        projectCosts,
        projects,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve admin dashboard",
    });
  }
};
