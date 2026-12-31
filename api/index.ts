import { createApp } from "../src/app.js";
import { initAuth } from "../src/config/auth.js";
import { connectDatabase, getMongoClient } from "../src/config/db.js";
import { logger } from "../src/config/logger.js";

let app: ReturnType<typeof createApp> | null = null;
let initPromise: Promise<void> | null = null;

/**
 * Lazily initializes MongoDB + Better Auth once, then creates the Express app.
 * Cached across warm serverless invocations; resets on error so retries can recover.
 */
async function getApp(): Promise<ReturnType<typeof createApp>> {
  if (app) return app;

  if (!initPromise) {
    initPromise = (async () => {
      try {
        const db = await connectDatabase();
        if (db) {
          const client = getMongoClient();
          initAuth(db, client);
          logger.info("Better Auth initialized with MongoDB adapter");
        } else {
          logger.warn(
            "Skipping Better Auth initialization: MongoDB not connected"
          );
        }
        app = createApp();
      } catch (error) {
        initPromise = null;
        throw error;
      }
    })();
  }

  await initPromise;
  return app!;
}

/**
 * Vercel serverless handler.
 */
export default async function handler(req: unknown, res: unknown) {
  const expressApp = await getApp();
  (expressApp as (req: unknown, res: unknown) => void)(req, res);
}
