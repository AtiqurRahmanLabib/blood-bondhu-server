import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";
import * as helmetModule from "helmet";
import { pinoHttp } from "pino-http";
import { getAuth, isAuthInitialized } from "./config/auth.js";
import { corsOptions } from "./config/cors.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware.js";
import { requestIdMiddleware } from "./middlewares/requestId.middleware.js";
import { apiV1Router } from "./shared/routes/index.js";

type HelmetFactory = () => express.RequestHandler;

const helmet: HelmetFactory =
  typeof helmetModule.default === "function"
    ? (helmetModule.default as unknown as HelmetFactory)
    : (helmetModule as unknown as HelmetFactory);

export function createApp() {
  const app = express();

  // Trust reverse proxy headers (Vercel/Render/Railway) so HTTPS Secure cookies work in production.
  if (env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId ?? "unknown",
    })
  );
  app.use(helmet());
  app.use(cors(corsOptions));

  // Mount Better Auth BEFORE express.json() so it can handle raw request streams.
  // Express 5 wildcard syntax requires *splat.
  if (isAuthInitialized()) {
    app.all("/api/auth/*splat", toNodeHandler(getAuth()));
  }

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.use("/api/v1", apiV1Router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
