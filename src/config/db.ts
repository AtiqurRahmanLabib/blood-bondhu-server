import { MongoClient, type Db } from "mongodb";
import { env } from "./env.js";
import { logger } from "./logger.js";

let client: MongoClient | null = null;
let database: Db | null = null;

/**
 * Ensures indexes required for the auth & user foundation exist.
 */
async function ensureIndexes(db: Db): Promise<void> {
  const users = db.collection("user");
  await users.createIndex({ email: 1 }, { name: "uq_user_email", unique: true });
  await users.createIndex(
    { status: 1, bloodGroup: 1, district: 1, upazila: 1, role: 1 },
    { name: "idx_donor_search" }
  );
  await users.createIndex(
    { status: 1, createdAt: -1 },
    { name: "idx_admin_users_list" }
  );

  const donationRequests = db.collection("donationRequests");
  await donationRequests.createIndex(
    { requesterId: 1, createdAt: -1 },
    { name: "idx_req_requester_created" }
  );
  await donationRequests.createIndex(
    { requesterId: 1, donationStatus: 1, createdAt: -1 },
    { name: "idx_req_requester_status_created" }
  );
  await donationRequests.createIndex(
    { donationStatus: 1, createdAt: -1 },
    { name: "idx_req_status_created" }
  );
  await donationRequests.createIndex(
    { createdAt: -1 },
    { name: "idx_req_created" }
  );
  await donationRequests.createIndex(
    { donorId: 1, createdAt: -1 },
    { name: "idx_req_donor" }
  );

  const fundings = db.collection("fundings");
  await fundings.createIndex(
    { transactionId: 1 },
    { name: "uq_funding_tx_id", unique: true }
  );
  await fundings.createIndex(
    { gatewaySessionId: 1 },
    { name: "idx_funding_gateway_session", sparse: true }
  );
  await fundings.createIndex(
    { paymentStatus: 1, fundingDate: -1 },
    { name: "idx_funding_status_date" }
  );
  await fundings.createIndex(
    { userId: 1, fundingDate: -1 },
    { name: "idx_funding_user" }
  );
}

/**
 * Connects the singleton MongoClient when MONGODB_URI is configured.
 */
export async function connectDatabase(): Promise<Db | null> {
  if (database) {
    return database;
  }

  if (!env.MONGODB_URI) {
    logger.warn(
      "MONGODB_URI is not set; skipping MongoDB connection for base startup."
    );
    return null;
  }

  client = new MongoClient(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
  });

  await client.connect();
  database = client.db(env.MONGODB_DB_NAME);
  await ensureIndexes(database);
  logger.info({ dbName: env.MONGODB_DB_NAME }, "MongoDB connected");

  return database;
}

export function getMongoClient(): MongoClient {
  if (!client) {
    throw new Error("MongoClient has not been initialized.");
  }
  return client;
}

export function getDatabase(): Db {
  if (!database) {
    throw new Error("Database has not been initialized.");
  }
  return database;
}

export function isDatabaseConnected(): boolean {
  return database !== null;
}

export async function disconnectDatabase(): Promise<void> {
  if (!client) {
    return;
  }

  await client.close();
  client = null;
  database = null;
  logger.info("MongoDB disconnected");
}
