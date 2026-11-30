
import Invitation from "../models/Invitation.js";
import User from "../models/User.js";
import { hashPassword } from "../utils/password.js";
import { hashToken } from "../utils/token.js";
import { generateEmployeeId } from "../utils/employeeId.js";

export const acceptInvitation = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Token and password are required",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const tokenHash = hashToken(token);

    const invitation = await Invitation.findOne({
      tokenHash,
      acceptedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!invitation) {
      return res.status(400).json({
        success: false,
        message: "Invitation is invalid or expired",
      });
    }

    if (!invitation.name || invitation.name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "This invitation has no valid employee name. Please request a new invitation.",
      });
    }

    const existingUser = await User.findOne({
      email: invitation.email,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const hashedPassword = await hashPassword(password);
    const employeeId = await generateEmployeeId();

    const user = await User.create({
      name: invitation.name.trim(),
      email: invitation.email,
      password: hashedPassword,
      employeeId,
      department: invitation.department,
      role: "employee",
      isActive: true,
    });

    invitation.acceptedAt = new Date();
    await invitation.save();

    return res.status(201).json({
      success: true,
      message: "Invitation accepted. Your employee account is now active.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        employeeId: user.employeeId,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Invitation acceptance error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to activate employee account",
    });
  }
};
