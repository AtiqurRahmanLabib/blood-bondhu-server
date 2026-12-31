import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import {
  initiateCheckoutController,
  listFundingsController,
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
