
import mongoose from "mongoose";
import User from "../models/User.js";
import Invitation from "../models/Invitation.js";
import { generateToken, hashToken } from "../utils/token.js";

// INVITE EMPLOYEE
export const inviteEmployee = async (req, res) => {
  try {
    const { name, email, department } = req.body;

    if (!name?.trim() || !email?.trim() || !department?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, email and department are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const existingInvitation = await Invitation.findOne({
      email: normalizedEmail,
      acceptedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (existingInvitation) {
      return res.status(409).json({
        success: false,
        message: "An active invitation already exists",
      });
    }

    const token = generateToken();
    const tokenHash = hashToken(token);

    const expiryHours = Number(
      process.env.INVITATION_EXPIRY_HOURS || 24
    );

    const expiresAt = new Date(
      Date.now() + expiryHours * 60 * 60 * 1000
    );

    await Invitation.create({
      name: name.trim(),
      email: normalizedEmail,
      department: department.trim(),
      tokenHash,
      invitedBy: req.user._id,
      expiresAt,
    });

    const clientUrl = process.env.CLIENT_URL || "http://localhost:4200";

    const invitationLink = new URL(
  "/accept-invitation",
  clientUrl
);

invitationLink.searchParams.set("token", token);

    invitationLink.searchParams.set("token", token);

    return res.status(201).json({
      success: true,
      message: "Employee invitation created successfully",
      invitation: {
        name: name.trim(),
        email: normalizedEmail,
        department: department.trim(),
        expiresAt,
        invitationLink: invitationLink.toString(),
      },
    });
  } catch (error) {
    console.error("Employee invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create employee invitation",
    });
  }
};


// GET ALL EMPLOYEES
export const getEmployees = async (req, res) => {
  try {
    const employees = await User.find({ role: "employee" })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: employees.length,
      employees,
    });
  } catch (error) {
    console.error("Get employees error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve employees",
    });
  }
};


// GET EMPLOYEE BY ID
export const getEmployeeById = async (req, res) => {
  try {
    const employee = await User.findOne({
      _id: req.params.id,
      role: "employee",
    }).select("-password");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    return res.status(200).json({
      success: true,
      employee,
    });
  } catch (error) {
    console.error("Get employee details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve employee details",
    });
  }
};


// UPDATE EMPLOYEE
export const updateEmployee = async (req, res) => {
  try {
    const { name, department } = req.body;

    if (!name || !department || !name.trim() || !department.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name and department are required",
      });
    }

    const employee = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "employee",
      },
      {
        name: name.trim(),
        department: department.trim(),
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      employee,
    });
  } catch (error) {
    console.error("Update employee error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update employee",
    });
  }
};


// ACTIVATE OR DEACTIVATE EMPLOYEE
export const toggleEmployeeStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });
    }

    const employee = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "employee",
      },
      {
        isActive,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Employee account ${
        isActive ? "activated" : "deactivated"
      } successfully`,
      employee,
    });
  } catch (error) {
    console.error("Toggle employee status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update employee status",
    });
  }
};


// UPDATE EMPLOYEE HOURLY RATE
export const setEmployeeHourlyRate = async (req, res) => {
  try {
    const { id } = req.params;
    const { hourlyRate } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    if (
      typeof hourlyRate !== "number" ||
      !Number.isFinite(hourlyRate) ||
      hourlyRate < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Hourly rate must be a valid non-negative number",
      });
    }

    const employee = await User.findOneAndUpdate(
      { _id: id, role: "employee" },
      { hourlyRate },
      {
        returnDocument: "after",
        runValidators: true,
      }
    ).select("-password");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Employee hourly rate updated successfully",
      employee,
    });
  } catch (error) {
    console.error("Set employee hourly rate error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update employee hourly rate",
    });
  }
};
