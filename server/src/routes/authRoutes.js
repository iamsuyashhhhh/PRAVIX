import express from "express";
import { login, getMe, logout } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/logout", protect, logout);

router.get("/admin-check", protect, authorize("admin"), (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome Admin! You have access to this resource.",
    role: req.user.role,
  });
});

export default router;
