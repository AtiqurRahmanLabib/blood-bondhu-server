import type { CorsOptions } from "cors";
import { env } from "./env.js";
import { ForbiddenError } from "../shared/errors/AppError.js";

const allowedOrigins = new Set([...env.CORS_ORIGINS, env.FRONTEND_URL]);

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }

    callback(new ForbiddenError("Origin is not allowed by CORS policy"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-request-id"],
  credentials: true,
};
