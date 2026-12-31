import type { Request, Response } from "express";
import { UnauthorizedError } from "../../shared/errors/AppError.js";
import { sendSuccess } from "../../shared/utils/apiResponse.js";
import { asyncHandler } from "../../shared/utils/asyncHandler.js";
import {
  acceptDonationRequest,
  changeDonationRequestStatus,
  createDonationRequest,
  editDonationRequest,
  getDonationRequestDetails,
  listAllDonationRequests,
  listMyDonationRequests,
  listPublicPendingRequests,
  removeDonationRequest,
} from "./donationRequests.service.js";
import {
  listDonationRequestsQuerySchema,
  listPublicRequestsQuerySchema,
  type CreateDonationRequestInput,
  type UpdateDonationRequestInput,
  type UpdateDonationStatusInput,
} from "./donationRequests.validation.js";

export const createDonationRequestController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const created = await createDonationRequest(
      req.user,
      req.body as CreateDonationRequestInput
    );
    sendSuccess(res, 201, "Donation request created successfully", created);
  }
);

export const listPublicRequestsController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listPublicRequestsQuerySchema.parse(req.query);
    const { items, meta } = await listPublicPendingRequests(query);
    sendSuccess(res, 200, "Pending donation requests retrieved", items, meta);
  }
);

export const listMyRequestsController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const query = listDonationRequestsQuerySchema.parse(req.query);
    const { items, meta } = await listMyDonationRequests(req.user.id, query);
    sendSuccess(res, 200, "Your donation requests retrieved", items, meta);
  }
);

export const listAllRequestsController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listDonationRequestsQuerySchema.parse(req.query);
    const { items, meta } = await listAllDonationRequests(query);
    sendSuccess(res, 200, "All donation requests retrieved", items, meta);
  }
);

export const getDonationRequestDetailsController = asyncHandler(
  async (req: Request, res: Response) => {
    const request = await getDonationRequestDetails(String(req.params.id));
    sendSuccess(res, 200, "Donation request details retrieved", request);
  }
);

export const acceptDonationRequestController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const updated = await acceptDonationRequest(
      String(req.params.id),
      req.user
    );
    sendSuccess(res, 200, "Donation confirmed successfully", updated);
  }
);

export const editDonationRequestController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const updated = await editDonationRequest(
      String(req.params.id),
      req.user,
      req.body as UpdateDonationRequestInput
    );
    sendSuccess(res, 200, "Donation request updated successfully", updated);
  }
);

export const deleteDonationRequestController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    await removeDonationRequest(String(req.params.id), req.user);
    sendSuccess(res, 200, "Donation request deleted successfully", null);
  }
);

export const updateDonationStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const updated = await changeDonationRequestStatus(
      String(req.params.id),
      req.user,
      req.body as UpdateDonationStatusInput
    );
    sendSuccess(res, 200, "Donation status updated successfully", updated);
  }
);
