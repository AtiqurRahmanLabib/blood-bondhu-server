import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { Db, MongoClient } from "mongodb";
import { env } from "../config/env.js";

function createAuthInstance(db: Db, client: MongoClient) {
  const isProd = env.NODE_ENV === "production";
  const trustedOrigins = Array.from(
    new Set([...env.CORS_ORIGINS, env.FRONTEND_URL])
  );

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL ?? `http://localhost:${env.PORT}`,
    trustedOrigins,
    database: mongodbAdapter(db, { client }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // 1 day
    },
    advanced: {
      useSecureCookies: isProd,
      defaultCookieAttributes: {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax",
        path: "/",
      },
    },
    user: {
      additionalFields: {
        bloodGroup: {
          type: "string",
          required: false,
          input: true,
        },
        district: {
          type: "string",
          required: false,
          input: true,
        },
        upazila: {
          type: "string",
          required: false,
          input: true,
        },
        role: {
          type: "string",
          required: false,
          defaultValue: "donor",
          input: false,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "active",
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            return {
              data: {
                ...user,
                email: user.email.trim().toLowerCase(),
                role: "donor",
                status: "active",
              },
            };
          },
        },
      },
    },
  });
}

export type AuthInstance = ReturnType<typeof createAuthInstance>;

let authInstance: AuthInstance | null = null;

/**
 * Initializes Better Auth using the existing MongoDB Db and MongoClient.
 * Does not create a second database connection.
 */
export function initAuth(db: Db, client: MongoClient): AuthInstance {
  if (!authInstance) {
    authInstance = createAuthInstance(db, client);
  }
  return authInstance;
}

export function getAuth(): AuthInstance {
  if (!authInstance) {
    throw new Error("Better Auth has not been initialized.");
  }
  return authInstance;
}

export function isAuthInitialized(): boolean {
  return authInstance !== null;
}
