import { AppError } from "../../shared/errors/AppError.js";
import {
  buildPagination,
  buildPaginationMeta,
} from "../../shared/utils/pagination.js";
import { findVerifiedFundings } from "./fundings.repository.js";
import type {
  InitiateFundingCheckoutInput,
  ListFundingsQuery,
} from "./fundings.validation.js";

export async function listVerifiedFundings(query: ListFundingsQuery) {
  const pagination = buildPagination(query.page, query.limit);
  const { items, total } = await findVerifiedFundings(pagination);
  return {
    items,
    meta: buildPaginationMeta(pagination.page, pagination.limit, total),
  };
}

/**
 * Payment provider checkout contract.
 * Intentionally refuses to fabricate verified payments until a real provider
 * (SSLCommerz or Stripe) is configured with server-side webhook/IPN verification.
 */
export async function initiateFundingCheckout(
  _input: InitiateFundingCheckoutInput
): Promise<never> {
  throw new AppError(
    501,
    "PAYMENT_PROVIDER_NOT_CONFIGURED",
    "Payment gateway integration is not configured yet. Configure SSLCommerz or Stripe credentials to accept verified payments."
  );
}
