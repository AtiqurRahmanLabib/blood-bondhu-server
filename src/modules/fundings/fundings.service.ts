import { randomUUID } from "node:crypto";
import { logger } from "../../config/logger.js";
import { AppError, BadRequestError } from "../../shared/errors/AppError.js";
import { parseObjectId } from "../../shared/utils/objectId.js";
import {
  buildPagination,
  buildPaginationMeta,
} from "../../shared/utils/pagination.js";
import type { AuthenticatedUser } from "../../types/express.js";
import {
  atomicMarkFundingSucceeded,
  findFundingByTransactionId,
  findVerifiedFundings,
  insertInitiatedFunding,
  markFundingPendingWithSession,
  markFundingTerminalFailure,
} from "./fundings.repository.js";
import type { InitiateFundingCheckoutInput, ListFundingsQuery } from "./fundings.validation.js";
import {
  SSLCommerzProvider,
  isSSLCommerzConfigured,
} from "./providers/sslcommerz.provider.js";

const sslCommerz = new SSLCommerzProvider();

export async function listVerifiedFundings(query: ListFundingsQuery) {
  const pagination = buildPagination(query.page, query.limit);
  const { items, total } = await findVerifiedFundings(pagination);
  return {
    items,
    meta: buildPaginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function initiateFundingCheckout(
  user: AuthenticatedUser,
  input: InitiateFundingCheckoutInput
) {
  if (input.provider !== "sslcommerz") {
    throw new AppError(
      501,
      "PAYMENT_PROVIDER_NOT_CONFIGURED",
      "Only SSLCommerz is integrated in this build. Select SSLCommerz to continue."
    );
  }

  if (!isSSLCommerzConfigured()) {
    throw new AppError(
      501,
      "PAYMENT_PROVIDER_NOT_CONFIGURED",
      "SSLCommerz sandbox credentials are not configured on the server."
    );
  }

  const transactionId = `BB-${randomUUID()}`;
  const now = new Date();

  await insertInitiatedFunding({
    userId: parseObjectId(user.id, "userId"),
    contributorName: user.name,
    contributorEmail: user.email,
    amount: Number(input.amount.toFixed(2)),
    currency: input.currency,
    provider: "sslcommerz",
    transactionId,
    gatewaySessionId: null,
    paymentStatus: "initiated",
    verifiedAt: null,
    fundingDate: now,
    createdAt: now,
    updatedAt: now,
  });

  try {
    const session = await sslCommerz.initiateCheckout({
      transactionId,
      amount: input.amount,
      currency: input.currency,
      customerName: user.name,
      customerEmail: user.email,
    });

    await markFundingPendingWithSession(
      transactionId,
      session.gatewaySessionId
    );

    return {
      transactionId,
      gatewayUrl: session.gatewayUrl,
      gatewaySessionId: session.gatewaySessionId,
    };
  } catch (error) {
    await markFundingTerminalFailure(transactionId, "failed");
    throw error;
  }
}

/**
 * Verifies an SSLCommerz IPN / success callback server-to-server.
 * Checks status, tran_id, amount, currency, and prevents duplicate processing.
 */
export async function verifySSLCommerzCallback(params: {
  tranId?: string;
  valId?: string;
}): Promise<"verified" | "already_verified" | "invalid"> {
  if (!params.tranId || !params.valId) {
    return "invalid";
  }

  const existing = await findFundingByTransactionId(params.tranId);
  if (!existing) {
    logger.warn({ tranId: params.tranId }, "SSLCommerz callback for unknown transaction");
    return "invalid";
  }

  if (existing.paymentStatus === "succeeded") {
    return "already_verified";
  }

  let validation;
  try {
    validation = await sslCommerz.validateTransaction(params.valId);
  } catch (err) {
    logger.warn(
      { tranId: params.tranId, err: err instanceof Error ? err.message : "validation_error" },
      "SSLCommerz server validation failed"
    );
    return "invalid";
  }

  const isValidStatus =
    validation.status === "VALID" || validation.status === "VALIDATED";
  const amountMatches =
    Math.abs(Number(validation.amount) - existing.amount) < 0.01;
  const currencyMatches =
    validation.currency.toUpperCase() === existing.currency.toUpperCase();
  const tranMatches = validation.tran_id === existing.transactionId;

  if (!isValidStatus || !amountMatches || !currencyMatches || !tranMatches) {
    logger.warn(
      {
        tranId: params.tranId,
        isValidStatus,
        amountMatches,
        currencyMatches,
        tranMatches,
      },
      "SSLCommerz validation mismatch"
    );
    await markFundingTerminalFailure(params.tranId, "failed");
    return "invalid";
  }

  const updated = await atomicMarkFundingSucceeded(params.tranId);
  if (!updated) {
    return "already_verified";
  }

  logger.info({ tranId: params.tranId }, "SSLCommerz funding verified and recorded");
  return "verified";
}

export async function handleSSLCommerzFailure(
  tranId?: string,
  kind: "fail" | "cancel" = "fail"
): Promise<void> {
  if (!tranId) {
    return;
  }
  await markFundingTerminalFailure(
    tranId,
    kind === "cancel" ? "canceled" : "failed"
  );
}

export function assertValidTransactionId(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new BadRequestError("Missing transaction ID");
  }
  return value.trim();
}
