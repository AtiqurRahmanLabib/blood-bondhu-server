import { Router } from "express";
import { chatbotRouter } from "../../modules/chatbot/chatbot.route.js";
import { donationRequestsRouter } from "../../modules/donation-requests/donationRequests.route.js";
import { donorsRouter } from "../../modules/donors/donors.route.js";
import { fundingsRouter } from "../../modules/fundings/fundings.route.js";
import { statsRouter } from "../../modules/stats/stats.route.js";
import { uploadsRouter } from "../../modules/uploads/uploads.route.js";
import { usersRouter } from "../../modules/users/users.route.js";
import { healthRouter } from "./health.route.js";

/**
 * Mounts versioned API module routers under /api/v1.
 */
export const apiV1Router = Router();

apiV1Router.use("/health", healthRouter);
apiV1Router.use("/users", usersRouter);
apiV1Router.use("/donation-requests", donationRequestsRouter);
apiV1Router.use("/donors", donorsRouter);
apiV1Router.use("/stats", statsRouter);
apiV1Router.use("/fundings", fundingsRouter);
apiV1Router.use("/uploads", uploadsRouter);
apiV1Router.use("/chatbot", chatbotRouter);
