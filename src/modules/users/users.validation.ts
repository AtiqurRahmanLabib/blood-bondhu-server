import { ObjectId } from "mongodb";
import { z } from "zod";
import { BLOOD_GROUPS } from "../../shared/constants/bloodGroups.js";
import { USER_ROLES, USER_STATUSES } from "../../shared/constants/roles.js";

/**
 * Strictly allows editable profile fields only (§4.1).
 * email, role, status, and _id are intentionally omitted so Zod strips/rejects them.
 */
export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    image: z
      .string()
      .url()
      .refine((url) => url.startsWith("https://"), {
        message: "Avatar URL must use HTTPS",
      })
      .optional(),
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    district: z.string().trim().min(1).max(100).optional(),
    upazila: z.string().trim().min(1).max(100).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one editable profile field must be provided",
  });

export const userIdParamsSchema = z.object({
  id: z.string().refine((val) => ObjectId.isValid(val), {
    message: "Invalid user ID",
  }),
});

export const listUsersQuerySchema = z.object({
  status: z.enum(USER_STATUSES).optional(),
  role: z.enum(USER_ROLES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const updateUserStatusSchema = z
  .object({
    status: z.enum(USER_STATUSES),
  })
  .strict();

export const updateUserRoleSchema = z
  .object({
    role: z.enum(USER_ROLES),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
