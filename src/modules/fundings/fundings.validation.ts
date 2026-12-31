import { z } from "zod";
import { PAYMENT_PROVIDERS } from "./fundings.types.js";

export const listFundingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const initiateFundingCheckoutSchema = z
  .object({
    amount: z.coerce.number().finite().positive("Amount must be greater than 0"),
    currency: z.enum(["BDT", "USD"]).default("BDT"),
    provider: z.enum(PAYMENT_PROVIDERS).default("sslcommerz"),
  })
  .strict();

export type ListFundingsQuery = z.infer<typeof listFundingsQuerySchema>;
export type InitiateFundingCheckoutInput = z.infer<
  typeof initiateFundingCheckoutSchema
>;
