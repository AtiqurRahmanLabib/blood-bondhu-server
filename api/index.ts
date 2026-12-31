import { createApp } from "../dist/app.js";
import { initAuth } from "../dist/config/auth.js";
import { connectDatabase, getMongoClient } from "../dist/config/db.js";
import { logger } from "../dist/config/logger.js";

let app: ReturnType<typeof createApp> | null = null;
let initPromise: Promise<void> | null = null;

/**
 * Lazily initializes MongoDB + Better Auth once, then creates the Express app.
 * Cached across serverless invocations (Vercel may reuse containers).
 */
async function getApp(): Promise<ReturnType<typeof createApp>> {
  if (app) return app;

  if (!initPromise) {
    initPromise = (async () => {
      const db = await connectDatabase();
      if (db) {
        const client = getMongoClient();
        initAuth(db, client);
        logger.info("Better Auth initialized with MongoDB adapter");
      } else {
        logger.warn("Skipping Better Auth initialization: MongoDB not connected");
      }
      app = createApp();
    })();
  }

  await initPromise;
  return app!;
}

/**
 * Vercel serverless handler. Express apps are callable as (req, res) => void,
 * which matches Vercel's Node.js request/response signature.
 */
export default async function handler(req: unknown, res: unknown) {
  const a = await getApp();
  (a as (req: unknown, res: unknown) => void)(req, res);
}
