import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  requireActiveUser,
  requireRole,
} from "../../middlewares/rbac.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import {
  acceptDonationRequestController,
  createDonationRequestController,
  deleteDonationRequestController,
  editDonationRequestController,
  getDonationRequestDetailsController,
  listAllRequestsController,
  listMyRequestsController,
  listPublicRequestsController,
  updateDonationStatusController,
} from "./donationRequests.controller.js";
import {
  createDonationRequestSchema,
  donationRequestIdParamsSchema,
  listDonationRequestsQuerySchema,
  listPublicRequestsQuerySchema,
  updateDonationRequestSchema,
  updateDonationStatusSchema,
} from "./donationRequests.validation.js";

export const donationRequestsRouter = Router();

// Register static paths BEFORE /:id
donationRequestsRouter.get(
  "/public",
  validateRequest({ query: listPublicRequestsQuerySchema }),
  listPublicRequestsController
);

donationRequestsRouter.get(
  "/mine",
  requireAuth,
  validateRequest({ query: listDonationRequestsQuerySchema }),
  listMyRequestsController
);

donationRequestsRouter.post(
  "/",
  requireAuth,
  requireRole("donor"),
  requireActiveUser,
  validateRequest({ body: createDonationRequestSchema }),
  createDonationRequestController
);

donationRequestsRouter.get(
  "/",
  requireAuth,
  requireRole("admin", "volunteer"),
  validateRequest({ query: listDonationRequestsQuerySchema }),
  listAllRequestsController
);

donationRequestsRouter.get(
  "/:id",
  requireAuth,
  validateRequest({ params: donationRequestIdParamsSchema }),
  getDonationRequestDetailsController
);

donationRequestsRouter.post(
  "/:id/donate",
  requireAuth,
  requireActiveUser,
  validateRequest({ params: donationRequestIdParamsSchema }),
  acceptDonationRequestController
);

donationRequestsRouter.patch(
  "/:id/status",
  requireAuth,
  validateRequest({
    params: donationRequestIdParamsSchema,
    body: updateDonationStatusSchema,
  }),
  updateDonationStatusController
);

donationRequestsRouter.patch(
  "/:id",
  requireAuth,
  validateRequest({
    params: donationRequestIdParamsSchema,
    body: updateDonationRequestSchema,
  }),
  editDonationRequestController
);

donationRequestsRouter.delete(
  "/:id",
  requireAuth,
  validateRequest({ params: donationRequestIdParamsSchema }),
  deleteDonationRequestController
);
