import express from "express";
import { authorize } from "../middleware/roleMiddleware.js";
import {
  startTimer,
  heartbeatTimer,
  pauseTimer,
  resumeTimer,
  stopTimer,
  getCurrentTimer,
  getAllTimeLogs,
  getTimeLogSummary,
  getProjectCostSummary,
} from "../controllers/timeLogController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/start", protect, startTimer);
router.post("/heartbeat", protect, heartbeatTimer);
router.post("/pause", protect, pauseTimer);
router.post("/resume", protect, resumeTimer);
router.post("/stop", protect, stopTimer);
router.get("/current", protect, getCurrentTimer);
router.get("/history", protect, authorize("admin"), getAllTimeLogs);
router.get("/summary", protect, authorize("admin"), getTimeLogSummary);
router.get(
  "/project-summary",
  protect,
  authorize("admin"),
  getProjectCostSummary
);

export default router;