import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import {
  getFundingStatusController,
  initiateCheckoutController,
  listFundingsController,
  sslCommerzCancelController,
  sslCommerzFailController,
  sslCommerzIpnController,
  sslCommerzSuccessController,
} from "./fundings.controller.js";
import {
  initiateFundingCheckoutSchema,
  listFundingsQuerySchema,
} from "./fundings.validation.js";

export const fundingsRouter = Router();

fundingsRouter.get(
  "/",
  requireAuth,
  validateRequest({ query: listFundingsQuerySchema }),
  listFundingsController
);

fundingsRouter.post(
  "/checkout",
  requireAuth,
  validateRequest({ body: initiateFundingCheckoutSchema }),
  initiateCheckoutController
);

fundingsRouter.get(
  "/status/:transactionId",
  requireAuth,
  getFundingStatusController
);

// SSLCommerz server callbacks & IPN (never trust frontend params alone)
fundingsRouter.post("/sslcommerz/success", sslCommerzSuccessController);
fundingsRouter.post("/sslcommerz/fail", sslCommerzFailController);
fundingsRouter.post("/sslcommerz/cancel", sslCommerzCancelController);
fundingsRouter.post("/sslcommerz/ipn", sslCommerzIpnController);
