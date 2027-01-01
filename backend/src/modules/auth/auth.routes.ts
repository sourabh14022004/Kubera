import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth.js";

const router = Router();

// GET /api/auth/me
router.get("/me", ...requireAuth, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "User authenticated successfully.",
    user: res.locals.KuberaUser,
  });
});

export default router;