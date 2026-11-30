
import express from "express";
import {
  createTask,
  getTasks,
  updateTask,
  updateTaskStatus,
} from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/", protect, createTask);
router.get("/", protect, getTasks);
router.put("/:id", protect, updateTask);
router.patch("/:id/status", protect, updateTaskStatus);

export default router;
