import mongoose from "mongoose";
import TimeLog from "../models/TimeLog.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import User from "../models/User.js";

export const startTimer = async (req, res) => {
  try {
    const { taskId } = req.body;

    if (req.user.role !== "employee") {
      return res.status(403).json({
        success: false,
        message: "Only employees can start a work timer",
      });
    }

    if (!taskId || !mongoose.isValidObjectId(taskId)) {
      return res.status(400).json({
        success: false,
        message: "A valid task ID is required",
      });
    }

    const employee = await User.findById(req.user._id);

    if (!employee || !employee.isActive) {
      return res.status(403).json({
        success: false,
        message: "Employee account is inactive",
      });
    }

    if (!Number.isFinite(employee.hourlyRate) || employee.hourlyRate <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid hourly rate must be configured before tracking time",
      });
    }

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    if (task.assignedTo.toString() !== employee._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "This task is not assigned to you",
      });
    }

    if (task.status === "completed") {
      return res.status(400).json({
        success: false,
        message: "Cannot track time on a completed task",
      });
    }

    const project = await Project.findById(task.project);

    if (!project || project.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "The project must be active before tracking time",
      });
    }

    const assignedToProject = project.assignedEmployees.some(
      (id) => id.toString() === employee._id.toString()
    );

    if (!assignedToProject) {
      return res.status(403).json({
        success: false,
        message: "You are no longer assigned to this project",
      });
    }

    const existingTimer = await TimeLog.findOne({
      employee: employee._id,
      isActive: true,
    });

    if (existingTimer) {
      return res.status(409).json({
        success: false,
        message: "You already have an active timer",
        timeLog: existingTimer,
      });
    }

    const now = new Date();

    const timeLog = await TimeLog.create({
      employee: employee._id,
      project: project._id,
      task: task._id,
      status: "running",
      isActive: true,
      startedAt: now,
      activeSegmentStartedAt: now,
      lastHeartbeatAt: now,
      segments: [
        {
          startedAt: now,
          endedAt: null,
          durationSeconds: 0,
        },
      ],
      hourlyRateSnapshot: employee.hourlyRate,
      totalSeconds: 0,
      totalCost: 0,
    });

    return res.status(201).json({
      success: true,
      message: "Timer started successfully",
      timeLog,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You already have an active timer",
      });
    }

    console.error("Start timer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to start timer",
    });
  }
};


export const heartbeatTimer = async (req, res) => {
  try {
    const timeLog = await TimeLog.findOne({
      employee: req.user._id,
      isActive: true,
      status: "running",
    });

    if (!timeLog) {
      return res.status(404).json({
        success: false,
        message: "No running timer found",
      });
    }

    const now = new Date();

    timeLog.lastHeartbeatAt = now;
    await timeLog.save();

    return res.status(200).json({
      success: true,
      message: "Heartbeat received successfully",
      lastHeartbeatAt: timeLog.lastHeartbeatAt,
    });
  } catch (error) {
    console.error("Heartbeat error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update heartbeat",
    });
  }
};


export const pauseTimer = async (req, res) => {
  try {
    const timeLog = await TimeLog.findOne({
      employee: req.user._id,
      isActive: true,
      status: "running",
    });

    if (!timeLog) {
      return res.status(404).json({
        success: false,
        message: "No running timer found",
      });
    }

    const now = new Date();

    const segment = timeLog.segments[timeLog.segments.length - 1];

    if (!segment || segment.endedAt) {
      return res.status(400).json({
        success: false,
        message: "No active work segment found",
      });
    }

    const durationSeconds = Math.max(
      0,
      Math.floor((now.getTime() - segment.startedAt.getTime()) / 1000)
    );

    segment.endedAt = now;
    segment.durationSeconds = durationSeconds;

    timeLog.totalSeconds += durationSeconds;
    timeLog.activeSegmentStartedAt = null;
    timeLog.status = "paused";
    timeLog.interruptionReason = "manual_pause";

    await timeLog.save();

    return res.status(200).json({
      success: true,
      message: "Timer paused successfully",
      timeLog,
    });
  } catch (error) {
    console.error("Pause timer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to pause timer",
    });
  }
};


export const resumeTimer = async (req, res) => {
  try {
    const timeLog = await TimeLog.findOne({
      employee: req.user._id,
      isActive: true,
      status: "paused",
    });

    if (!timeLog) {
      return res.status(404).json({
        success: false,
        message: "No paused timer found",
      });
    }

    const now = new Date();

    timeLog.status = "running";
    timeLog.activeSegmentStartedAt = now;
    timeLog.lastHeartbeatAt = now;
    timeLog.interruptionReason = null;

    timeLog.segments.push({
      startedAt: now,
      endedAt: null,
      durationSeconds: 0,
    });

    await timeLog.save();

    return res.status(200).json({
      success: true,
      message: "Timer resumed successfully",
      timeLog,
    });
  } catch (error) {
    console.error("Resume timer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to resume timer",
    });
  }
};


export const stopTimer = async (req, res) => {
  try {
    const timeLog = await TimeLog.findOne({
      employee: req.user._id,
      isActive: true,
      status: { $in: ["running", "paused"] },
    });

    if (!timeLog) {
      return res.status(404).json({
        success: false,
        message: "No active timer found",
      });
    }

    const now = new Date();

    if (timeLog.status === "running") {
      const segment = timeLog.segments[timeLog.segments.length - 1];

      if (!segment || segment.endedAt) {
        return res.status(400).json({
          success: false,
          message: "No active work segment found",
        });
      }

      const durationSeconds = Math.max(
        0,
        Math.floor((now.getTime() - segment.startedAt.getTime()) / 1000)
      );

      segment.endedAt = now;
      segment.durationSeconds = durationSeconds;
      timeLog.totalSeconds += durationSeconds;
    }

    timeLog.status = "stopped";
    timeLog.isActive = false;
    timeLog.endedAt = now;
    timeLog.activeSegmentStartedAt = null;
    timeLog.interruptionReason = "manual_stop";

    timeLog.totalCost = Number(
      ((timeLog.totalSeconds / 3600) * timeLog.hourlyRateSnapshot).toFixed(2)
    );

    await timeLog.save();

    return res.status(200).json({
      success: true,
      message: "Timer stopped successfully",
      timeLog,
    });
  } catch (error) {
    console.error("Stop timer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to stop timer",
    });
  }
};

export const getCurrentTimer = async (req, res) => {
  try {
    if (req.user.role !== "employee") {
      return res.status(403).json({
        success: false,
        message: "Only employees can access their current timer",
      });
    }

    const timeLog = await TimeLog.findOne({
      employee: req.user._id,
      isActive: true,
    })
      .populate("project", "projectId name")
      .populate("task", "taskId title status");

    return res.status(200).json({
      success: true,
      message: timeLog
        ? "Current timer retrieved successfully"
        : "No active timer found",
      timeLog: timeLog || null,
    });
  } catch (error) {
    console.error("Get current timer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve current timer",
    });
  }
};


export const getAllTimeLogs = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    const timeLogs = await TimeLog.find()
      .populate("employee", "name email employeeId department")
      .populate("project", "projectId name")
      .populate("task", "taskId title")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: timeLogs.length,
      timeLogs,
    });
  } catch (error) {
    console.error("Get all time logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve time logs",
    });
  }
};


export const getTimeLogSummary = async (req, res) => {
  try {
    const summary = await TimeLog.aggregate([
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
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "employee",
        },
      },
      {
        $unwind: "$employee",
      },
      {
        $project: {
          _id: 0,
          employeeId: "$employee.employeeId",
          employeeName: "$employee.name",
          department: "$employee.department",
          totalSeconds: 1,
          totalHours: {
            $round: [{ $divide: ["$totalSeconds", 3600] }, 2],
          },
          totalCost: { $round: ["$totalCost", 2] },
          totalSessions: 1,
        },
      },
      {
        $sort: { totalCost: -1 },
      },
    ]);

    const totals = summary.reduce(
      (result, employee) => {
        result.totalSeconds += employee.totalSeconds;
        result.totalCost += employee.totalCost;
        result.totalSessions += employee.totalSessions;
        return result;
      },
      {
        totalSeconds: 0,
        totalCost: 0,
        totalSessions: 0,
      }
    );

    return res.status(200).json({
      success: true,
      employeeCount: summary.length,
      totalHours: Number((totals.totalSeconds / 3600).toFixed(2)),
      totalCost: Number(totals.totalCost.toFixed(2)),
      totalSessions: totals.totalSessions,
      employees: summary,
    });
  } catch (error) {
    console.error("Time log summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate time log summary",
    });
  }
};


export const getProjectCostSummary = async (req, res) => {
  try {
    const projects = await TimeLog.aggregate([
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
          employees: { $addToSet: "$employee" },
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
      {
        $unwind: "$project",
      },
      {
        $project: {
          _id: 0,
          projectId: "$project.projectId",
          projectName: "$project.name",
          totalSeconds: 1,
          totalHours: {
            $round: [{ $divide: ["$totalSeconds", 3600] }, 2],
          },
          totalCost: {
            $round: ["$totalCost", 2],
          },
          totalSessions: 1,
          employeeCount: {
            $size: "$employees",
          },
        },
      },
      {
        $sort: {
          totalCost: -1,
        },
      },
    ]);

    const totals = projects.reduce(
      (result, project) => {
        result.totalSeconds += project.totalSeconds;
        result.totalCost += project.totalCost;
        result.totalSessions += project.totalSessions;
        return result;
      },
      {
        totalSeconds: 0,
        totalCost: 0,
        totalSessions: 0,
      }
    );

    return res.status(200).json({
      success: true,
      projectCount: projects.length,
      totalHours: Number((totals.totalSeconds / 3600).toFixed(2)),
      totalCost: Number(totals.totalCost.toFixed(2)),
      totalSessions: totals.totalSessions,
      projects,
    });
  } catch (error) {
    console.error("Project cost summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate project cost summary",
    });
  }
};


