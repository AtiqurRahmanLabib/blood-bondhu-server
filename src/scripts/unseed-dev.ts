import "dotenv/config";
import type { ObjectId } from "mongodb";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { logger } from "../config/logger.js";

const SEED_BATCH_MARKER = "blood-bondhu-dev-v1";

function assertSafeDevelopmentEnv(): void {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  if (nodeEnv === "production") {
    throw new Error("Refusing to unseed when NODE_ENV=production.");
  }
  if (nodeEnv !== "development") {
    throw new Error(
      `Refusing to unseed for NODE_ENV="${nodeEnv}". Set NODE_ENV=development.`
    );
  }
  if (process.env.ALLOW_DEV_SEED !== "true") {
    throw new Error(
      "Refusing to unseed without explicit opt-in: set ALLOW_DEV_SEED=true."
    );
  }
}

/**
 * Deletes ONLY records created by seed-dev.ts (matched by seedBatch marker).
 * Never touches real or non-seeded user data.
 */
async function unseedDatabase(): Promise<void> {
  assertSafeDevelopmentEnv();
  const db = await connectDatabase();
  if (!db) {
    throw new Error("Database connection failed.");
  }

  const usersCol = db.collection("user");
  const seededUsers = await usersCol
    .find({ seedBatch: SEED_BATCH_MARKER }, { projection: { _id: 1 } })
    .toArray();
  const seededUserIds = seededUsers.map((u) => u._id as ObjectId);

  const [fundingsResult, requestsResult, accountsResult, sessionsResult, usersResult] =
    await Promise.all([
      db.collection("fundings").deleteMany({ seedBatch: SEED_BATCH_MARKER }),
      db
        .collection("donationRequests")
        .deleteMany({ seedBatch: SEED_BATCH_MARKER }),
      seededUserIds.length > 0
        ? db.collection("account").deleteMany({ userId: { $in: seededUserIds } })
        : Promise.resolve({ deletedCount: 0 }),
      seededUserIds.length > 0
        ? db.collection("session").deleteMany({ userId: { $in: seededUserIds } })
        : Promise.resolve({ deletedCount: 0 }),
      usersCol.deleteMany({ seedBatch: SEED_BATCH_MARKER }),
    ]);

  logger.info(
    {
      seedBatch: SEED_BATCH_MARKER,
      deletedFundings: fundingsResult.deletedCount,
      deletedRequests: requestsResult.deletedCount,
      deletedAccounts: accountsResult.deletedCount,
      deletedSessions: sessionsResult.deletedCount,
      deletedUsers: usersResult.deletedCount,
    },
    "Development seed records removed"
  );
}

void unseedDatabase()
  .then(async () => {
    await disconnectDatabase();
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    logger.fatal(
      { err: error instanceof Error ? error.message : "Unseed failed" },
      "Development unseed failed"
    );
    await disconnectDatabase();
    process.exit(1);
  });
