import pino from "pino";
import { env } from "./env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "confirmPassword",
      "*.password",
      "*.token",
      "MONGODB_URI",
      "JWT_SECRET",
      "STRIPE_SECRET_KEY",
      "STRIPE_WEBHOOK_SECRET",
      "SSLCOMMERZ_STORE_PASS",
      "AI_API_KEY",
      "IMAGEBB_API_KEY",
    ],
    censor: "[REDACTED]",
  },
  base: {
    service: "blood-bondhu-server",
    env: env.NODE_ENV,
  },
});
