import type { Request, Response } from "express";
import { UnauthorizedError } from "../../shared/errors/AppError.js";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
  changeUserRole,
  changeUserStatus,
  getMyProfile,
  listUsersForAdmin,
  updateMyProfile,
} from "./users.service.js";
import {
  listUsersQuerySchema,
  type UpdateProfileInput,
  type UpdateUserRoleInput,
  type UpdateUserStatusInput,
} from "./users.validation.js";

export const getMeController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const profile = await getMyProfile(req.user.id);
    sendSuccess(res, 200, "Profile retrieved successfully", profile);
  }
);

export const updateMeController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const updated = await updateMyProfile(
      req.user.id,
      req.body as UpdateProfileInput
    );
    sendSuccess(res, 200, "Profile updated successfully", updated);
  }
);

export const listUsersController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listUsersQuerySchema.parse(req.query);
    const { items, meta } = await listUsersForAdmin(query);
    sendSuccess(res, 200, "Users retrieved successfully", items, meta);
  }
);

export const updateUserStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const { status } = req.body as UpdateUserStatusInput;
    const updated = await changeUserStatus(
      req.user.id,
      String(req.params.id),
      status
    );
    sendSuccess(res, 200, "User status updated successfully", updated);
  }
);

export const updateUserRoleController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const { role } = req.body as UpdateUserRoleInput;
    const updated = await changeUserRole(
      req.user.id,
      String(req.params.id),
      role
    );
    sendSuccess(res, 200, "User role updated successfully", updated);
  }
);
