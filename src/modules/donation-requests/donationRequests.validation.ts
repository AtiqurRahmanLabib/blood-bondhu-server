import { ObjectId } from "mongodb";
import { z } from "zod";
import { BLOOD_GROUPS } from "../../shared/constants/bloodGroups.js";
import { DONATION_STATUSES } from "../../shared/constants/donationStatus.js";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const dateStringSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Invalid donation date",
  });

export const donationRequestIdParamsSchema = z.object({
  id: z.string().refine((val) => ObjectId.isValid(val), {
    message: "Invalid donation request ID",
  }),
});

/**
 * Create donation request schema (§5.3).
 * Intentionally `.strict()` and omits donationStatus, requesterId/Name/Email, and donor*.
 */
export const createDonationRequestSchema = z
  .object({
    recipientName: z.string().trim().min(2).max(100),
    recipientDistrict: z.string().trim().min(1).max(100),
    recipientUpazila: z.string().trim().min(1).max(100),
    hospitalName: z.string().trim().min(2).max(150),
    fullAddress: z.string().trim().min(3).max(250),
    bloodGroup: z.enum(BLOOD_GROUPS),
    donationDate: dateStringSchema,
    donationTime: z
      .string()
      .trim()
      .regex(timeRegex, "Time must be in HH:mm (24-hour) format"),
    requestMessage: z.string().trim().min(5).max(1000),
  })
  .strict();

export const updateDonationRequestSchema = z
  .object({
    recipientName: z.string().trim().min(2).max(100).optional(),
    recipientDistrict: z.string().trim().min(1).max(100).optional(),
    recipientUpazila: z.string().trim().min(1).max(100).optional(),
    hospitalName: z.string().trim().min(2).max(150).optional(),
    fullAddress: z.string().trim().min(3).max(250).optional(),
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    donationDate: dateStringSchema.optional(),
    donationTime: z
      .string()
      .trim()
      .regex(timeRegex, "Time must be in HH:mm (24-hour) format")
      .optional(),
    requestMessage: z.string().trim().min(5).max(1000).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const updateDonationStatusSchema = z
  .object({
    donationStatus: z.enum(["done", "canceled"]),
  })
  .strict();

export const listDonationRequestsQuerySchema = z.object({
  status: z.enum(DONATION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const listPublicRequestsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateDonationRequestInput = z.infer<
  typeof createDonationRequestSchema
>;
export type UpdateDonationRequestInput = z.infer<
  typeof updateDonationRequestSchema
>;
export type UpdateDonationStatusInput = z.infer<
  typeof updateDonationStatusSchema
>;
export type ListDonationRequestsQuery = z.infer<
  typeof listDonationRequestsQuerySchema
>;
export type ListPublicRequestsQuery = z.infer<
  typeof listPublicRequestsQuerySchema
>;
