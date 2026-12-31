import "dotenv/config";
import { z } from "zod";
import { initAuth } from "../config/auth.js";
import {
  connectDatabase,
  disconnectDatabase,
  getMongoClient,
} from "../config/db.js";
import { logger } from "../config/logger.js";
import { BLOOD_GROUPS } from "../shared/constants/bloodGroups.js";

const bootstrapEnvSchema = z.object({
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET (min 32 chars) is required"),
  ADMIN_EMAIL: z.string().trim().email("ADMIN_EMAIL must be a valid email"),
  ADMIN_PASSWORD: z
    .string()
    .min(8, "ADMIN_PASSWORD must be at least 8 characters"),
  ADMIN_NAME: z.string().trim().min(2, "ADMIN_NAME is required").max(100),
  ADMIN_BLOOD_GROUP: z.enum(BLOOD_GROUPS).default("O+"),
  ADMIN_DISTRICT: z.string().trim().min(1).default("Dhaka"),
  ADMIN_UPAZILA: z.string().trim().min(1).default("Dhanmondi"),
  ADMIN_IMAGE: z.string().url().optional(),
});

/**
 * Safe one-time admin bootstrap script.
 * Reads credentials from environment variables and never prints secrets/passwords.
 */
async function bootstrapAdmin(): Promise<void> {
  const parsed = bootstrapEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid bootstrap environment: ${issues}`);
  }

  const config = parsed.data;
  const normalizedEmail = config.ADMIN_EMAIL.toLowerCase();

  const db = await connectDatabase();
  if (!db) {
    throw new Error("Database connection failed");
  }

  const client = getMongoClient();
  const auth = initAuth(db, client);
  const users = db.collection("user");

  const existing = await users.findOne(
    { email: normalizedEmail },
    { projection: { _id: 1, role: 1, status: 1 } }
  );

  if (existing) {
    await users.updateOne(
      { _id: existing._id },
      {
        $set: {
          role: "admin",
          status: "active",
          updatedAt: new Date(),
        },
      }
    );
    logger.info(
      { email: normalizedEmail },
      "Existing user promoted to active admin"
    );
    return;
  }

  await auth.api.signUpEmail({
    body: {
      email: normalizedEmail,
      password: config.ADMIN_PASSWORD,
      name: config.ADMIN_NAME,
      image: config.ADMIN_IMAGE,
      bloodGroup: config.ADMIN_BLOOD_GROUP,
      district: config.ADMIN_DISTRICT,
      upazila: config.ADMIN_UPAZILA,
    },
  });

  await users.updateOne(
    { email: normalizedEmail },
    {
      $set: {
        role: "admin",
        status: "active",
        updatedAt: new Date(),
      },
    }
  );

  logger.info({ email: normalizedEmail }, "Admin account bootstrapped");
}

void bootstrapAdmin()
  .then(async () => {
    await disconnectDatabase();
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    logger.fatal(
      { err: error instanceof Error ? error.message : "Bootstrap failed" },
      "Admin bootstrap failed"
    );
    await disconnectDatabase();
    process.exit(1);
  });
