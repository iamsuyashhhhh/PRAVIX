
import "dotenv/config";
import connectDB from "../config/database.js";
import User from "../models/User.js";
import { hashPassword } from "../utils/password.js";


const createAdmin = async () => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Admin environment variables are missing");
    }

    await connectDB();

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      console.log("An admin account already exists");
      return;
    }

    const hashedPassword = await hashPassword(ADMIN_PASSWORD);

    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "admin",
      department: "Administration",
      isActive: true,
    });

    console.log("PRAVIX admin account created successfully");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
};

createAdmin();
