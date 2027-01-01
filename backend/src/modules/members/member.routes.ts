
import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth.js";
import { requireRole } from "../../middlewares/requireRole.js";
import { getAllMembersController } from "./member.controller.js";

const router = Router();

// Authenticate every Members endpoint.
router.use(...requireAuth);

// Only management roles can access member information.
router.get(
  "/",
  requireRole(
    "SUPER_ADMIN",
    "ADMIN",
    "CLUB_PRESIDENT",
    "VICE_PRESIDENT",
  ),
  getAllMembersController,
);

export default router;
