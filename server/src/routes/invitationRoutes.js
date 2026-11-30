import express from "express";
import { acceptInvitation } from "../controllers/invitationController.js";

const router = express.Router();

router.post("/accept", acceptInvitation);

export default router;
