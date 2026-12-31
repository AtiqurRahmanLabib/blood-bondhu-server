import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { UnauthorizedError } from "../../shared/errors/AppError.js";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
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

function redirectToFunding(res: Response, status: string): void {
  const target = `${env.FRONTEND_URL.replace(/\/+$/, "")}/funding?payment=${encodeURIComponent(status)}`;
  res.redirect(303, target);
}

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
    redirectToFunding(
      res,
      result === "invalid" ? "verification_failed" : "success"
    );
  }
);

export const sslCommerzFailController = asyncHandler(
  async (req: Request, res: Response) => {
    const tranId = extractCallbackField(req, "tran_id");
    await handleSSLCommerzFailure(tranId, "fail");
    redirectToFunding(res, "failed");
  }
);

export const sslCommerzCancelController = asyncHandler(
  async (req: Request, res: Response) => {
    const tranId = extractCallbackField(req, "tran_id");
    await handleSSLCommerzFailure(tranId, "cancel");
    redirectToFunding(res, "canceled");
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
