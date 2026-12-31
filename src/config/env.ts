import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:3000")
      .transform((value) =>
        value
          .split(",")
          .map((origin) => origin.trim().replace(/\/+$/, ""))
          .filter(Boolean)
      ),
    FRONTEND_URL: z
      .string()
      .url()
      .default("http://localhost:3000")
      .transform((value) => value.replace(/\/+$/, "")),
    MONGODB_URI: z.string().min(1).optional(),
    MONGODB_DB_NAME: z.string().min(1).default("blood-bondhu"),
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    BETTER_AUTH_URL: z
      .string()
      .url()
      .optional()
      .transform((value) => (value ? value.replace(/\/+$/, "") : value)),
    IMAGEBB_API_KEY: z.string().min(1).optional(),
    SSLCOMMERZ_STORE_ID: z.string().min(1).optional(),
    SSLCOMMERZ_STORE_PASS: z.string().min(1).optional(),
    SSLCOMMERZ_IS_LIVE: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    AI_API_KEY: z.string().min(1).optional(),
    AI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
      if (!data.MONGODB_URI) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MONGODB_URI"],
          message: "MONGODB_URI is required when NODE_ENV is production",
        });
      }
      if (!data.BETTER_AUTH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["BETTER_AUTH_SECRET"],
          message:
            "BETTER_AUTH_SECRET (min 32 chars) is required when NODE_ENV is production",
        });
      }
      if (!data.BETTER_AUTH_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["BETTER_AUTH_URL"],
          message: "BETTER_AUTH_URL is required when NODE_ENV is production",
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

export const env = parsed.data;
export type Env = typeof env;
