import type { Request, Response } from "express";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import { getDashboardOverview } from "./stats.service.js";

export const getStatsOverviewController = asyncHandler(
  async (_req: Request, res: Response) => {
    const overview = await getDashboardOverview();
    sendSuccess(res, 200, "Dashboard statistics retrieved", overview);
  }
);
