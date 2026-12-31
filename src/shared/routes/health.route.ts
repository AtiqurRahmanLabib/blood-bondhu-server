import { Router } from "express";
import { isDatabaseConnected } from "../../config/db.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  sendSuccess(res, 200, "Service is healthy", {
    status: "ok",
    database: isDatabaseConnected() ? "connected" : "not_configured",
    uptimeSeconds: Math.floor(process.uptime()),
  });
});
