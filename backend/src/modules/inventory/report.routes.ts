import { Router } from "express";
import { requireAuth } from "../../middlewares/requireAuth.js";
import { 
    getBorrowingAnalyticsController, 
    getDamageLossAnalyticsController, 
    getInventoryActivityTrendsController, 
    getInventoryOverviewController, 
    getMovementAnalyticsController, 
    getMovementHistoryController, 
    getStockAlertsController 
} from "./report.controller.js";
import { requireRole } from "../../middlewares/requireRole.js";

const router = Router();

router.use(...requireAuth);

// Global reporting is restricted to management roles.
const requireManagement = requireRole(
  "SUPER_ADMIN",
  "ADMIN",
  "CLUB_PRESIDENT",
  "VICE_PRESIDENT",
)

// GET stock overview
router.get(
  "/overview",
  requireManagement,
  getInventoryOverviewController,
);

// GET stock alerts
router.get(
  "/stock-alerts",
  requireManagement,
  getStockAlertsController,
);

// GET movements route
router.get(
  "/movements",
  requireManagement,
  getMovementHistoryController,
);

// GET movement analytics route
router.get(
  "/movement-analytics",
  requireManagement,
  getMovementAnalyticsController);

// GET damage loss analytics
router.get(
  "/damage-loss-analytics",
  requireManagement,
  getDamageLossAnalyticsController);

// GET borrowing analytics
router.get(
  "/borrowing-analytics",
  requireManagement,
  getBorrowingAnalyticsController);

// GET inventory activity trends
router.get(
  "/activity-trends",
  requireManagement,
  getInventoryActivityTrendsController);

export default router;