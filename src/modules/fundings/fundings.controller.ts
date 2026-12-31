import type { Request, Response } from "express";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
  initiateFundingCheckout,
  listVerifiedFundings,
} from "./fundings.service.js";
import {
  listFundingsQuerySchema,
  type InitiateFundingCheckoutInput,
} from "./fundings.validation.js";

export const listFundingsController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listFundingsQuerySchema.parse(req.query);
    const { items, meta } = await listVerifiedFundings(query);
    sendSuccess(res, 200, "Verified funding records retrieved", items, meta);
  }
);

export const initiateCheckoutController = asyncHandler(
  async (req: Request, _res: Response) => {
    await initiateFundingCheckout(req.body as InitiateFundingCheckoutInput);
  }
);
