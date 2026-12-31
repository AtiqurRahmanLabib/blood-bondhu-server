import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { getAuth, isAuthInitialized } from "../config/auth.js";
import { getDatabase } from "../config/db.js";
import type { BloodGroup } from "../shared/constants/bloodGroups.js";
import type { UserRole, UserStatus } from "../shared/constants/roles.js";
import { UnauthorizedError } from "../shared/errors/AppError.js";
import { asyncHandler } from "../shared/utils/asyncHandler.js";

interface RawUserDoc {
  _id: ObjectId;
  id?: string;
  email: string;
  name: string;
  image?: string | null;
  bloodGroup?: BloodGroup | null;
  district?: string | null;
  upazila?: string | null;
  role?: UserRole;
  status?: UserStatus;
}

/**
 * Verifies the Better Auth session cookie and always loads the live user
 * record (including role & status) from MongoDB.
 */
export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!isAuthInitialized()) {
      throw new UnauthorizedError("Authentication service is not configured");
    }

    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user?.id) {
      throw new UnauthorizedError("Authentication required");
    }

    const db = getDatabase();
    const users = db.collection<RawUserDoc>("user");

    const filter = ObjectId.isValid(session.user.id)
      ? { _id: new ObjectId(session.user.id) }
      : { email: session.user.email.trim().toLowerCase() };

    const userDoc = await users.findOne(filter, {
      projection: {
        _id: 1,
        email: 1,
        name: 1,
        image: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
        role: 1,
        status: 1,
      },
    });

    if (!userDoc) {
      throw new UnauthorizedError("User account not found");
    }

    req.user = {
      id: userDoc._id.toHexString(),
      email: userDoc.email,
      name: userDoc.name,
      image: userDoc.image ?? null,
      bloodGroup: userDoc.bloodGroup ?? null,
      district: userDoc.district ?? null,
      upazila: userDoc.upazila ?? null,
      role: userDoc.role ?? "donor",
      status: userDoc.status ?? "active",
    };

    next();
  }
);
