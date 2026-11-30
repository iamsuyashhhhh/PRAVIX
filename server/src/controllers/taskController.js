
import mongoose from "mongoose";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import { generateTaskId } from "../utils/taskId.js";

const recalculateProjectProgress = async (projectId) => {
  const totalTasks = await Task.countDocuments({ project: projectId });

  const completedTasks = await Task.countDocuments({
    project: projectId,
    status: "completed",
  });

  const progress =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  await Project.findByIdAndUpdate(projectId, { progress });

  return progress;
};

export const createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      projectId,
      assignedTo,
      priority,
      dueDate,
      estimatedHours,
    } = req.body;

    if (!title?.trim() || !projectId) {
      return res.status(400).json({
        success: false,
        message: "Title and project are required",
      });
    }

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Tasks can only be created under active projects",
      });
    }

    let employeeId;

    if (req.user.role === "admin") {
      if (!assignedTo || !mongoose.isValidObjectId(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "A valid assigned employee is required",
        });
      }

      employeeId = assignedTo;
    } else {
      employeeId = req.user._id;
    }

    const isAssigned = project.assignedEmployees.some(
      (id) => id.toString() === employeeId.toString()
    );

    if (!isAssigned) {
      return res.status(403).json({
        success: false,
        message: "Employee is not assigned to this project",
      });
    }

    const employee = await User.findOne({
      _id: employeeId,
      role: "employee",
      isActive: true,
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found",
      });
    }

    const hours = estimatedHours === undefined ? 0 : estimatedHours;

    if (
      typeof hours !== "number" ||
      !Number.isFinite(hours) ||
      hours < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Estimated hours must be a non-negative number",
      });
    }

    const task = await Task.create({
      taskId: await generateTaskId(),
      title: title.trim(),
      description,
      project: projectId,
      assignedTo: employeeId,
      createdBy: req.user._id,
      priority,
      dueDate: dueDate || null,
      estimatedHours: hours,
    });

    const projectProgress = await recalculateProjectProgress(projectId);

    await task.populate([
      { path: "project", select: "projectId name" },
      { path: "assignedTo", select: "name email employeeId" },
      { path: "createdBy", select: "name email" },
    ]);

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      task,
      projectProgress,
    });
  } catch (error) {
    console.error("Create task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create task",
    });
  }
};

export const getTasks = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { assignedTo: req.user._id };

    const tasks = await Task.find(filter)
      .populate("project", "projectId name")
      .populate("assignedTo", "name email employeeId")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    console.error("Get tasks error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tasks",
    });
  }
};


export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, priority, dueDate, estimatedHours } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      task.assignedTo.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot edit a task assigned to another employee",
      });
    }

    if (req.user.role !== "admin") {
      const project = await Project.findOne({
        _id: task.project,
        assignedEmployees: req.user._id,
      });

      if (!project) {
        return res.status(403).json({
          success: false,
          message: "You are no longer assigned to this project",
        });
      }
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Task title cannot be empty",
        });
      }

      task.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid task description",
        });
      }

      task.description = description.trim();
    }

    if (priority !== undefined) {
      const allowedPriorities = ["low", "medium", "high", "urgent"];

      if (!allowedPriorities.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }

      task.priority = priority;
    }

    if (dueDate !== undefined) {
      if (dueDate === null || dueDate === "") {
        task.dueDate = null;
      } else {
        const parsedDate = new Date(dueDate);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid due date",
          });
        }

        task.dueDate = parsedDate;
      }
    }

    if (estimatedHours !== undefined) {
      if (
        typeof estimatedHours !== "number" ||
        !Number.isFinite(estimatedHours) ||
        estimatedHours < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Estimated hours must be a non-negative number",
        });
      }

      task.estimatedHours = estimatedHours;
    }

    await task.save();

    await task.populate([
      { path: "project", select: "projectId name" },
      { path: "assignedTo", select: "name email employeeId" },
      { path: "createdBy", select: "name email" },
    ]);

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task,
    });
  } catch (error) {
    console.error("Update task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update task",
    });
  }
};

export const updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const allowedStatuses = ["todo", "in-progress", "review", "completed"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      task.assignedTo.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot update a task assigned to another employee",
      });
    }

    if (req.user.role !== "admin") {
      const project = await Project.findOne({
        _id: task.project,
        assignedEmployees: req.user._id,
      });

      if (!project) {
        return res.status(403).json({
          success: false,
          message: "You are no longer assigned to this project",
        });
      }
    }

    task.status = status;
    task.completedAt = status === "completed" ? new Date() : null;

    await task.save();

    const projectProgress = await recalculateProjectProgress(task.project);

    return res.status(200).json({
      success: true,
      message: "Task status updated successfully",
      task,
      projectProgress,
    });
  } catch (error) {
    console.error("Update task status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update task status",
    });
  }
};
