
import express from "express";
import {
  inviteEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  toggleEmployeeStatus,
  setEmployeeHourlyRate,
} from "../controllers/employeeController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/invite", protect, authorize("admin"), inviteEmployee);
router.get("/", protect, authorize("admin"), getEmployees);
router.get("/:id", protect, authorize("admin"), getEmployeeById);
router.put("/:id", protect, authorize("admin"), updateEmployee);
router.patch("/:id/status", protect, authorize("admin"), toggleEmployeeStatus);
router.patch("/:id/hourly-rate", protect, authorize("admin"), setEmployeeHourlyRate);


export default router;
