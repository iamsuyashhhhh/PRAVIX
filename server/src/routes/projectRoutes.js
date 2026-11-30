import express from "express";
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  assignEmployees,
  removeEmployee,
} from "../controllers/projectController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/", protect, authorize("admin"), createProject);
router.get("/", protect, getProjects);
router.get("/:id", protect, getProjectById);
router.put("/:id", protect, authorize("admin"), updateProject);
router.patch("/:id/assign", protect, authorize("admin"), assignEmployees);
router.patch("/:id/remove-employee", protect, authorize("admin"), removeEmployee);

export default router;
