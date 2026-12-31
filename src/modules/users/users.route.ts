import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/rbac.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import {
  getMeController,
  listUsersController,
  updateMeController,
  updateUserRoleController,
  updateUserStatusController,
} from "./users.controller.js";
import {
  listUsersQuerySchema,
  updateProfileSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamsSchema,
} from "./users.validation.js";

export const usersRouter = Router();

// Authenticated self profile routes (register before /:id)
usersRouter.get("/me", requireAuth, getMeController);
usersRouter.patch(
  "/me",
  requireAuth,
  validateRequest({ body: updateProfileSchema }),
  updateMeController
);

// Admin-only user management routes (§6.2)
usersRouter.get(
  "/",
  requireAuth,
  requireRole("admin"),
  validateRequest({ query: listUsersQuerySchema }),
  listUsersController
);

usersRouter.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin"),
  validateRequest({
    params: userIdParamsSchema,
    body: updateUserStatusSchema,
  }),
  updateUserStatusController
);

usersRouter.patch(
  "/:id/role",
  requireAuth,
  requireRole("admin"),
  validateRequest({
    params: userIdParamsSchema,
    body: updateUserRoleSchema,
  }),
  updateUserRoleController
);
