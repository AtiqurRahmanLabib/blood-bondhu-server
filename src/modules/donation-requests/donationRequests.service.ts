import { canTransitionDonationStatus } from "../../shared/constants/donationStatus.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError.js";
import { parseObjectId } from "../../shared/utils/objectId.js";
import {
  buildPagination,
  buildPaginationMeta,
} from "../../shared/utils/pagination.js";
import type { AuthenticatedUser } from "../../types/express.js";
import {
  atomicAcceptDonationRequest,
  atomicUpdateDonationStatus,
  deleteDonationRequestById,
  findDonationRequestById,
  findDonationRequests,
  findPublicPendingRequests,
  insertDonationRequest,
  updateDonationRequestById,
} from "./donationRequests.repository.js";
import type {
  CreateDonationRequestInput,
  ListDonationRequestsQuery,
  ListPublicRequestsQuery,
  UpdateDonationRequestInput,
  UpdateDonationStatusInput,
} from "./donationRequests.validation.js";

export async function createDonationRequest(
  user: AuthenticatedUser,
  input: CreateDonationRequestInput
) {
  const now = new Date();
  return insertDonationRequest({
    requesterId: parseObjectId(user.id, "requesterId"),
    requesterName: user.name,
    requesterEmail: user.email,
    recipientName: input.recipientName,
    recipientDistrict: input.recipientDistrict,
    recipientUpazila: input.recipientUpazila,
    hospitalName: input.hospitalName,
    fullAddress: input.fullAddress,
    bloodGroup: input.bloodGroup,
    donationDate: new Date(input.donationDate),
    donationTime: input.donationTime,
    requestMessage: input.requestMessage,
    donationStatus: "pending",
    donorId: null,
    donorName: null,
    donorEmail: null,
    donatedAt: null,
    createdAt: now,
    updatedAt: now,
  });
}

export async function listPublicPendingRequests(
  query: ListPublicRequestsQuery
) {
  const pagination = buildPagination(query.page, query.limit);
  const { items, total } = await findPublicPendingRequests(pagination);
  return {
    items,
    meta: buildPaginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function listMyDonationRequests(
  userId: string,
  query: ListDonationRequestsQuery
) {
  const pagination = buildPagination(query.page, query.limit);
  const { items, total } = await findDonationRequests(
    { requesterId: userId, status: query.status },
    pagination
  );
  return {
    items,
    meta: buildPaginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function listAllDonationRequests(
  query: ListDonationRequestsQuery
) {
  const pagination = buildPagination(query.page, query.limit);
  const { items, total } = await findDonationRequests(
    { status: query.status },
    pagination
  );
  return {
    items,
    meta: buildPaginationMeta(pagination.page, pagination.limit, total),
  };
}

export async function getDonationRequestDetails(id: string) {
  const request = await findDonationRequestById(id);
  if (!request) {
    throw new NotFoundError("Donation request not found");
  }
  return request;
}

export async function acceptDonationRequest(
  id: string,
  donor: AuthenticatedUser
) {
  const existing = await findDonationRequestById(id);
  if (!existing) {
    throw new NotFoundError("Donation request not found");
  }

  if (existing.donationStatus !== "pending") {
    throw new ConflictError("This donation request is no longer pending");
  }

  const updated = await atomicAcceptDonationRequest(id, {
    id: donor.id,
    name: donor.name,
    email: donor.email,
  });

  if (!updated) {
    throw new ConflictError(
      "This donation request has already been accepted by another donor"
    );
  }

  return updated;
}

export async function editDonationRequest(
  id: string,
  user: AuthenticatedUser,
  input: UpdateDonationRequestInput
) {
  const existing = await findDonationRequestById(id);
  if (!existing) {
    throw new NotFoundError("Donation request not found");
  }

  const isOwner = existing.requesterId === user.id;
  const isAdmin = user.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new ForbiddenError("Only the request owner or admin can edit this request");
  }

  const updated = await updateDonationRequestById(id, input);
  if (!updated) {
    throw new NotFoundError("Donation request not found");
  }

  return updated;
}

export async function removeDonationRequest(
  id: string,
  user: AuthenticatedUser
) {
  const existing = await findDonationRequestById(id);
  if (!existing) {
    throw new NotFoundError("Donation request not found");
  }

  const isOwner = existing.requesterId === user.id;
  const isAdmin = user.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new ForbiddenError(
      "Only the request owner or admin can delete this request"
    );
  }

  const deleted = await deleteDonationRequestById(id);
  if (!deleted) {
    throw new NotFoundError("Donation request not found");
  }
}

export async function changeDonationRequestStatus(
  id: string,
  user: AuthenticatedUser,
  input: UpdateDonationStatusInput
) {
  const existing = await findDonationRequestById(id);
  if (!existing) {
    throw new NotFoundError("Donation request not found");
  }

  const isOwner = existing.requesterId === user.id;
  const isPrivileged = user.role === "admin" || user.role === "volunteer";

  if (!isOwner && !isPrivileged) {
    throw new ForbiddenError(
      "Only the request owner, volunteer, or admin can update donation status"
    );
  }

  if (
    !canTransitionDonationStatus(existing.donationStatus, input.donationStatus)
  ) {
    throw new ConflictError(
      `Cannot transition donation status from ${existing.donationStatus} to ${input.donationStatus}`
    );
  }

  const updated = await atomicUpdateDonationStatus(
    id,
    existing.donationStatus,
    input.donationStatus
  );

  if (!updated) {
    throw new ConflictError(
      "Donation request status changed concurrently; please refresh and retry"
    );
  }

  return updated;
}
