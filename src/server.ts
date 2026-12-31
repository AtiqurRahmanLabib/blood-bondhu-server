import { createApp } from "./app.js";
import { initAuth } from "./config/auth.js";
import {
  connectDatabase,
  disconnectDatabase,
  getMongoClient,
} from "./config/db.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

async function startServer(): Promise<void> {
  const db = await connectDatabase();
  if (db) {
    initAuth(db, getMongoClient());
    logger.info("Better Auth initialized with MongoDB adapter");
  } else {
    logger.warn(
      "Skipping Better Auth initialization because MongoDB is not connected"
    );
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "Server listening");
  });

  const shutdown = (signal: NodeJS.Signals) => {
    logger.info({ signal }, "Shutting down server gracefully");
    server.close(() => {
      void disconnectDatabase()
        .then(() => process.exit(0))
        .catch((error: unknown) => {
          logger.error({ err: error }, "Error during database disconnect");
          process.exit(1);
        });
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

void startServer().catch((error: unknown) => {
  logger.fatal({ err: error }, "Failed to start server");
  process.exit(1);
});
