import type { Filter } from "mongodb";
import { getDatabase } from "../../config/db.js";
import type { BloodGroup } from "../../shared/constants/bloodGroups.js";
import type { UserRole, UserStatus } from "../../shared/constants/roles.js";
import { parseObjectId } from "../../shared/utils/objectId.js";
import type { PaginationParams } from "../../shared/utils/pagination.js";
import type { UpdateProfileInput } from "./users.validation.js";

export interface UserProfileRecord {
  id: string;
  email: string;
  name: string;
  image: string | null;
  bloodGroup: BloodGroup | null;
  district: string | null;
  upazila: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
}

interface UserDocument {
  _id: ReturnType<typeof parseObjectId>;
  email: string;
  name: string;
  image?: string | null;
  bloodGroup?: BloodGroup | null;
  district?: string | null;
  upazila?: string | null;
  role?: UserRole;
  status?: UserStatus;
  createdAt?: Date;
}

const USER_PUBLIC_PROJECTION = {
  _id: 1,
  email: 1,
  name: 1,
  image: 1,
  bloodGroup: 1,
  district: 1,
  upazila: 1,
  role: 1,
  status: 1,
  createdAt: 1,
} as const;

function mapUserProfile(doc: UserDocument): UserProfileRecord {
  return {
    id: doc._id.toHexString(),
    email: doc.email,
    name: doc.name,
    image: doc.image ?? null,
    bloodGroup: doc.bloodGroup ?? null,
    district: doc.district ?? null,
    upazila: doc.upazila ?? null,
    role: doc.role ?? "donor",
    status: doc.status ?? "active",
    ...(doc.createdAt ? { createdAt: doc.createdAt.toISOString() } : {}),
  };
}

export async function findUserProfileById(
  userId: string
): Promise<UserProfileRecord | null> {
  const db = getDatabase();
  const doc = await db.collection<UserDocument>("user").findOne(
    { _id: parseObjectId(userId, "userId") },
    { projection: USER_PUBLIC_PROJECTION }
  );

  return doc ? mapUserProfile(doc) : null;
}

export async function updateUserProfileById(
  userId: string,
  updates: UpdateProfileInput
): Promise<UserProfileRecord | null> {
  const db = getDatabase();
  const updated = await db.collection<UserDocument>("user").findOneAndUpdate(
    { _id: parseObjectId(userId, "userId") },
    {
      $set: {
        ...updates,
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
      projection: USER_PUBLIC_PROJECTION,
    }
  );

  return updated ? mapUserProfile(updated) : null;
}

export async function findUsersForAdmin(
  filter: { status?: UserStatus; role?: UserRole },
  pagination: PaginationParams
): Promise<{ items: UserProfileRecord[]; total: number }> {
  const db = getDatabase();
  const collection = db.collection<UserDocument>("user");
  const query: Filter<UserDocument> = {};

  if (filter.status) {
    query.status = filter.status;
  }
  if (filter.role) {
    query.role = filter.role;
  }

  const [docs, total] = await Promise.all([
    collection
      .find(query, { projection: USER_PUBLIC_PROJECTION })
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    items: docs.map(mapUserProfile),
    total,
  };
}

export async function countActiveAdmins(): Promise<number> {
  const db = getDatabase();
  return db
    .collection<UserDocument>("user")
    .countDocuments({ role: "admin", status: "active" });
}

export async function updateUserStatusById(
  userId: string,
  status: UserStatus
): Promise<UserProfileRecord | null> {
  const db = getDatabase();
  const updated = await db.collection<UserDocument>("user").findOneAndUpdate(
    { _id: parseObjectId(userId, "userId") },
    {
      $set: {
        status,
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
      projection: USER_PUBLIC_PROJECTION,
    }
  );

  return updated ? mapUserProfile(updated) : null;
}

export async function updateUserRoleById(
  userId: string,
  role: UserRole
): Promise<UserProfileRecord | null> {
  const db = getDatabase();
  const updated = await db.collection<UserDocument>("user").findOneAndUpdate(
    { _id: parseObjectId(userId, "userId") },
    {
      $set: {
        role,
        updatedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
      projection: USER_PUBLIC_PROJECTION,
    }
  );

  return updated ? mapUserProfile(updated) : null;
}
