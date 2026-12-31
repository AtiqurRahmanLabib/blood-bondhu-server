import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import {
  buildPagination,
  buildPaginationMeta,
} from "../../shared/utils/pagination.js";
import type { UserRole, UserStatus } from "../../shared/constants/roles.js";
import {
  countActiveAdmins,
  findUserProfileById,
  findUsersForAdmin,
  updateUserProfileById,
  updateUserRoleById,
  updateUserStatusById,
  type UserProfileRecord,
} from "./users.repository.js";
import type {
  ListUsersQuery,
  UpdateProfileInput,
} from "./users.validation.js";

export async function getMyProfile(userId: string): Promise<UserProfileRecord> {
  const profile = await findUserProfileById(userId);
  if (!profile) {
    throw new NotFoundError("User profile not found");
  }
  return profile;
}

export async function updateMyProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<UserProfileRecord> {
  const updated = await updateUserProfileById(userId, input);
  if (!updated) {
    throw new NotFoundError("User profile not found");
  }
  return updated;
}

export async function listUsersForAdmin(query: ListUsersQuery) {
  const pagination = buildPagination(query.page, query.limit);
  const { items, total } = await findUsersForAdmin(
    { status: query.status, role: query.role },
    pagination
  );

  return {
    items,
    meta: buildPaginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function changeUserStatus(
  actorId: string,
  targetUserId: string,
  nextStatus: UserStatus
): Promise<UserProfileRecord> {
  if (actorId === targetUserId && nextStatus === "blocked") {
    throw new BadRequestError("Admins cannot block their own account");
  }

  const target = await findUserProfileById(targetUserId);
  if (!target) {
    throw new NotFoundError("User not found");
  }

  if (
    target.role === "admin" &&
    target.status === "active" &&
    nextStatus === "blocked"
  ) {
    const activeAdmins = await countActiveAdmins();
    if (activeAdmins <= 1) {
      throw new ConflictError("Cannot block the last active admin account");
    }
  }

  const updated = await updateUserStatusById(targetUserId, nextStatus);
  if (!updated) {
    throw new NotFoundError("User not found");
  }
  return updated;
}

const ALLOWED_ADMIN_ROLE_TRANSITIONS: Record<UserRole, readonly UserRole[]> = {
  donor: ["volunteer", "admin"],
  volunteer: ["admin", "donor"],
  admin: ["volunteer", "donor"],
};

export async function changeUserRole(
  actorId: string,
  targetUserId: string,
  nextRole: UserRole
): Promise<UserProfileRecord> {
  if (actorId === targetUserId && nextRole !== "admin") {
    throw new BadRequestError("Admins cannot demote their own account");
  }

  const target = await findUserProfileById(targetUserId);
  if (!target) {
    throw new NotFoundError("User not found");
  }

  if (target.role === nextRole) {
    return target;
  }

  if (!ALLOWED_ADMIN_ROLE_TRANSITIONS[target.role].includes(nextRole)) {
    throw new BadRequestError(
      `Role transition from ${target.role} to ${nextRole} is not allowed`
    );
  }

  if (
    target.role === "admin" &&
    target.status === "active" &&
    nextRole !== "admin"
  ) {
    const activeAdmins = await countActiveAdmins();
    if (activeAdmins <= 1) {
      throw new ConflictError("Cannot demote the last active admin account");
    }
  }

  const updated = await updateUserRoleById(targetUserId, nextRole);
  if (!updated) {
    throw new NotFoundError("User not found");
  }
  return updated;
}
