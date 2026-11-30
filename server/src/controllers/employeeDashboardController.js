import Project from "../models/Project.js";
import Task from "../models/Task.js";
import TimeLog from "../models/TimeLog.js";

export const getEmployeeDashboard = async (req, res) => {
  try {
    const employeeId = req.user._id;

    const [
      totalProjects,
      totalTasks,
      completedTasks,
      pendingTasks,
      timeSummary,
      currentTimer,
      projects,
      tasks
    ] = await Promise.all([
      Project.countDocuments({ assignedEmployees: employeeId }),

      Task.countDocuments({ assignedTo: employeeId }),

      Task.countDocuments({
        assignedTo: employeeId,
        status: "completed"
      }),

      Task.countDocuments({
        assignedTo: employeeId,
        status: { $ne: "completed" }
      }),

      TimeLog.aggregate([
        {
          $match: {
            employee: employeeId,
            status: "stopped",
            isActive: false
          }
        },
        {
          $group: {
            _id: null,
            totalSeconds: { $sum: "$totalSeconds" },
            totalSessions: { $sum: 1 }
          }
        }
      ]),

      TimeLog.findOne({
        employee: employeeId,
        isActive: true
      })
        .populate("project", "projectId name")
        .populate("task", "taskId title"),

      Project.find({ assignedEmployees: employeeId })
        .select("projectId name status deadline progress"),

      Task.find({ assignedTo: employeeId })
        .populate("project", "projectId name")
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    const totalSeconds = timeSummary[0]?.totalSeconds || 0;

    res.status(200).json({
      success: true,
      dashboard: {
        overview: {
          totalProjects,
          totalTasks,
          completedTasks,
          pendingTasks
        },
        timeTracking: {
          totalSeconds,
          totalHours: Number((totalSeconds / 3600).toFixed(2)),
          totalSessions: timeSummary[0]?.totalSessions || 0
        },
        currentTimer,
        projects,
        recentTasks: tasks
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch employee dashboard",
      error: error.message
    });
  }
};