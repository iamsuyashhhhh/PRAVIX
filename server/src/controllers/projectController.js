
import mongoose from "mongoose";
import Project from "../models/Project.js";
import User from "../models/User.js";
import { generateProjectId } from "../utils/projectId.js";

export const createProject = async (req, res) => {
  try {
    const {
      name,
      description,
      startDate,
      deadline,
      assignedEmployees = [],
      projectManager = null,
      budget,
    } = req.body;

    if (
      !name?.trim() ||
      !description?.trim() ||
      !startDate ||
      !deadline ||
      budget === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "All required project fields must be provided",
      });
    }

    const parsedStartDate = new Date(startDate);
    const parsedDeadline = new Date(deadline);
    const parsedBudget = Number(budget);

    if (
      Number.isNaN(parsedStartDate.getTime()) ||
      Number.isNaN(parsedDeadline.getTime()) ||
      parsedDeadline < parsedStartDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid project dates",
      });
    }

    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      return res.status(400).json({
        success: false,
        message: "Budget must be a valid non-negative number",
      });
    }

    if (
      !Array.isArray(assignedEmployees) ||
      !assignedEmployees.every((id) =>
        mongoose.isValidObjectId(id)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Assigned employees must be valid employee IDs",
      });
    }

    if (
      projectManager !== null &&
      !mongoose.isValidObjectId(projectManager)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project manager ID",
      });
    }

    const employeeIds = [...new Set(assignedEmployees.map(String))];

    const users = await User.find({
      _id: { $in: employeeIds },
      role: "employee",
      isActive: true,
    }).select("_id");

    if (users.length !== employeeIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more assigned employees are invalid or inactive",
      });
    }

    if (projectManager && !employeeIds.includes(String(projectManager))) {
      return res.status(400).json({
        success: false,
        message: "Project manager must be assigned to the project",
      });
    }

    const projectId = await generateProjectId();

    const project = await Project.create({
      projectId,
      name: name.trim(),
      description: description.trim(),
      startDate: parsedStartDate,
      deadline: parsedDeadline,
      assignedEmployees: employeeIds,
      projectManager,
      budget: parsedBudget,
      createdBy: req.user._id,
    });

    const populatedProject = await Project.findById(project._id)
      .populate("assignedEmployees", "name email employeeId")
      .populate("projectManager", "name email employeeId")
      .populate("createdBy", "name email");

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project: populatedProject,
    });
  } catch (error) {
    console.error("Create project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create project",
    });
  }
};



export const getProjects = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { assignedEmployees: req.user._id };

    const projects = await Project.find(filter)
      .populate("assignedEmployees", "name email employeeId")
      .populate("projectManager", "name email employeeId")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("Get projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve projects",
    });
  }
};




export const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findById(id)
      .populate("assignedEmployees", "name email employeeId")
      .populate("projectManager", "name email employeeId")
      .populate("createdBy", "name email");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const isAssigned = project.assignedEmployees.some(
      (employee) => employee._id.toString() === req.user._id.toString()
    );

    if (req.user.role !== "admin" && !isAssigned) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this project",
      });
    }

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    console.error("Get project details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve project details",
    });
  }
};




export const assignEmployees = async (req, res) => {
  try {
    const { employeeIds, projectManager } = req.body;

    if (
      !Array.isArray(employeeIds) ||
      employeeIds.length === 0 ||
      !employeeIds.every((id) => mongoose.isValidObjectId(id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid employee IDs",
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const uniqueIds = [...new Set(employeeIds.map(String))];

    const users = await User.find({
      _id: { $in: uniqueIds },
      role: "employee",
      isActive: true,
    }).select("_id");

    if (users.length !== uniqueIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more employees are invalid or inactive",
      });
    }

    const updatedIds = [
      ...new Set([
        ...project.assignedEmployees.map((id) => id.toString()),
        ...uniqueIds,
      ]),
    ];

    if (projectManager !== undefined) {
      if (
        projectManager !== null &&
        !mongoose.isValidObjectId(projectManager)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid project manager ID",
        });
      }

      if (
        projectManager !== null &&
        !updatedIds.includes(String(projectManager))
      ) {
        return res.status(400).json({
          success: false,
          message: "Project manager must be assigned to the project",
        });
      }

      project.projectManager = projectManager;
    }

    project.assignedEmployees = updatedIds;

    await project.save();

    const populatedProject = await Project.findById(project._id)
      .populate("assignedEmployees", "name email employeeId")
      .populate("projectManager", "name email employeeId")
      .populate("createdBy", "name email");

    return res.status(200).json({
      success: true,
      message: "Employees assigned successfully",
      project: populatedProject,
    });
  } catch (error) {
    console.error("Assign employees error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to assign employees",
    });
  }
};


export const removeEmployee = async (req, res) => {
  try {
    const { employeeId } = req.body;

    if (!mongoose.isValidObjectId(employeeId)) {
      return res.status(400).json({
        success: false,
        message: "Valid employee ID is required",
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const isAssigned = project.assignedEmployees.some(
      (id) => id.toString() === employeeId
    );

    if (!isAssigned) {
      return res.status(404).json({
        success: false,
        message: "Employee is not assigned to this project",
      });
    }

    project.assignedEmployees = project.assignedEmployees.filter(
      (id) => id.toString() !== employeeId
    );

    if (project.projectManager?.toString() === employeeId) {
      project.projectManager = null;
    }

    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate("assignedEmployees", "name email employeeId")
      .populate("projectManager", "name email employeeId")
      .populate("createdBy", "name email");

    return res.status(200).json({
      success: true,
      message: "Employee removed from project successfully",
      project: updatedProject,
    });
  } catch (error) {
    console.error("Remove employee error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove employee from project",
    });
  }
};


export const updateProjectProgress = async (req, res) => {
  try {
    const { progress } = req.body;

    if (
      typeof progress !== "number" ||
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Progress must be an integer between 0 and 100",
      });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (project.status === "completed" && progress !== 100) {
      return res.status(400).json({
        success: false,
        message: "Completed projects must have 100% progress",
      });
    }

    project.progress = progress;

    if (progress === 100) {
      project.status = "completed";
    }

    await project.save();

    return res.status(200).json({
      success: true,
      message: "Project progress updated successfully",
      project,
    });
  } catch (error) {
    console.error("Update project progress error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update project progress",
    });
  }
};


export const updateProject = async (req, res) => {
  try {
    const {
      name,
      description,
      startDate,
      deadline,
      budget,
      status,
      assignedEmployees,
      projectManager,
    } = req.body;

    const allowedStatuses = [
      "planning",
      "active",
      "on-hold",
      "completed",
    ];

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Project name cannot be empty",
        });
      }

      updates.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Project description cannot be empty",
        });
      }

      updates.description = description.trim();
    }

    if (budget !== undefined) {
      const parsedBudget = Number(budget);

      if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid project budget",
        });
      }

      updates.budget = parsedBudget;
    }

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project status",
        });
      }

      updates.status = status;
    }

    if (startDate !== undefined) {
      const parsedStartDate = new Date(startDate);

      if (Number.isNaN(parsedStartDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid start date",
        });
      }

      updates.startDate = parsedStartDate;
    }

    if (deadline !== undefined) {
      const parsedDeadline = new Date(deadline);

      if (Number.isNaN(parsedDeadline.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid deadline",
        });
      }

      updates.deadline = parsedDeadline;
    }

    const existingProject = await Project.findById(req.params.id);

    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const finalStartDate = updates.startDate || existingProject.startDate;
    const finalDeadline = updates.deadline || existingProject.deadline;

    if (finalDeadline < finalStartDate) {
      return res.status(400).json({
        success: false,
        message: "Deadline cannot be before the start date",
      });
    }

    if (assignedEmployees !== undefined) {
      if (
        !Array.isArray(assignedEmployees) ||
        !assignedEmployees.every((id) => mongoose.isValidObjectId(id))
      ) {
        return res.status(400).json({
          success: false,
          message: "Assigned employees must be valid employee IDs",
        });
      }

      const uniqueIds = [...new Set(assignedEmployees.map(String))];

      const users = await User.find({
        _id: { $in: uniqueIds },
        role: "employee",
        isActive: true,
      }).select("_id");

      if (users.length !== uniqueIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more employees are invalid or inactive",
        });
      }

      updates.assignedEmployees = uniqueIds;
    }

    if (projectManager !== undefined) {
      if (
        projectManager !== null &&
        !mongoose.isValidObjectId(projectManager)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid project manager ID",
        });
      }

      const finalEmployeeIds =
        updates.assignedEmployees ||
        existingProject.assignedEmployees.map((id) => id.toString());

      if (
        projectManager !== null &&
        !finalEmployeeIds.includes(String(projectManager))
      ) {
        return res.status(400).json({
          success: false,
          message: "Project manager must be assigned to the project",
        });
      }

      updates.projectManager = projectManager;
    }

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .populate("assignedEmployees", "name email employeeId")
      .populate("projectManager", "name email employeeId")
      .populate("createdBy", "name email");

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project,
    });
  } catch (error) {
    console.error("Update project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update project",
    });
  }
};

