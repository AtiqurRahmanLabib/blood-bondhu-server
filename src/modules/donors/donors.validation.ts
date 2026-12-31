import { z } from "zod";
import { BLOOD_GROUPS } from "../../shared/constants/bloodGroups.js";

export const donorSearchQuerySchema = z.object({
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(1).max(100).optional(),
  upazila: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type DonorSearchQuery = z.infer<typeof donorSearchQuerySchema>;
