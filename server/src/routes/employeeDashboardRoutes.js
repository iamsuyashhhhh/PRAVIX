import express from "express";
import { getEmployeeDashboard } from "../controllers/employeeDashboardController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/", protect, authorize("employee"), getEmployeeDashboard);

export default router;