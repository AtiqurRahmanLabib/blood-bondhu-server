import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { UnauthorizedError } from "../../shared/errors/AppError.js";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
  getFundingStatusByTransactionId,
  handleSSLCommerzFailure,
  initiateFundingCheckout,
  listVerifiedFundings,
  verifySSLCommerzCallback,
} from "./fundings.service.js";
import {
  listFundingsQuerySchema,
  type InitiateFundingCheckoutInput,
} from "./fundings.validation.js";

function extractCallbackField(req: Request, key: string): string | undefined {
  const body = req.body as Record<string, unknown> | undefined;
  const fromBody = body?.[key];
  if (typeof fromBody === "string" && fromBody.trim()) {
    return fromBody.trim();
  }
  const fromQuery = req.query[key];
  if (typeof fromQuery === "string" && fromQuery.trim()) {
    return fromQuery.trim();
  }
  return undefined;
}

function redirectToFundingPage(
  res: Response,
  path: "/funding/success" | "/funding/failed",
  params: Record<string, string | undefined>
): void {
  const url = new URL(`${env.FRONTEND_URL.replace(/\/+$/, "")}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value) {
      url.searchParams.set(key, value);
    }
  }
  res.redirect(303, url.toString());
}

export const getFundingStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const status = await getFundingStatusByTransactionId(
      String(req.params.transactionId),
      req.user
    );
    sendSuccess(res, 200, "Funding transaction status retrieved", status);
  }
);

export const listFundingsController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listFundingsQuerySchema.parse(req.query);
    const { items, meta } = await listVerifiedFundings(query);
    sendSuccess(res, 200, "Verified funding records retrieved", items, meta);
  }
);

export const initiateCheckoutController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await initiateFundingCheckout(
      req.user,
      req.body as InitiateFundingCheckoutInput
    );
    sendSuccess(res, 201, "Payment session initialized", session);
  }
);

export const sslCommerzSuccessController = asyncHandler(
  async (req: Request, res: Response) => {
    const tranId = extractCallbackField(req, "tran_id");
    const valId = extractCallbackField(req, "val_id");
    const result = await verifySSLCommerzCallback({ tranId, valId });
    if (result === "invalid") {
      redirectToFundingPage(res, "/funding/failed", {
        reason: "verification_failed",
        tran_id: tranId,
      });
      return;
    }
    redirectToFundingPage(res, "/funding/success", { tran_id: tranId });
  }
);

export const sslCommerzFailController = asyncHandler(
  async (req: Request, res: Response) => {
    const tranId = extractCallbackField(req, "tran_id");
    await handleSSLCommerzFailure(tranId, "fail");
    redirectToFundingPage(res, "/funding/failed", {
      reason: "failed",
      tran_id: tranId,
    });
  }
);

export const sslCommerzCancelController = asyncHandler(
  async (req: Request, res: Response) => {
    const tranId = extractCallbackField(req, "tran_id");
    await handleSSLCommerzFailure(tranId, "cancel");
    redirectToFundingPage(res, "/funding/failed", {
      reason: "canceled",
      tran_id: tranId,
    });
  }
);

export const sslCommerzIpnController = asyncHandler(
  async (req: Request, res: Response) => {
    const tranId = extractCallbackField(req, "tran_id");
    const valId = extractCallbackField(req, "val_id");
    const result = await verifySSLCommerzCallback({ tranId, valId });

    if (result === "invalid") {
      res.status(400).json({
        success: false,
        message: "IPN verification failed",
      });
      return;
    }

    sendSuccess(res, 200, "IPN processed", { status: result });
  }
);
