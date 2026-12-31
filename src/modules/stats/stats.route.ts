import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/rbac.middleware.js";
import { getStatsOverviewController } from "./stats.controller.js";

export const statsRouter = Router();

statsRouter.get(
  "/overview",
  requireAuth,
  requireRole("admin", "volunteer"),
  getStatsOverviewController
);
