import type { Filter } from "mongodb";
import { getDatabase } from "../../config/db.js";
import type { DonationStatus } from "../../shared/constants/donationStatus.js";
import { parseObjectId } from "../../shared/utils/objectId.js";
import type { PaginationParams } from "../../shared/utils/pagination.js";
import type {
  DonationRequestDTO,
  DonationRequestDocument,
  PublicDonationRequestDTO,
} from "./donationRequests.types.js";
import type { UpdateDonationRequestInput } from "./donationRequests.validation.js";

const COLLECTION = "donationRequests";

function getCollection() {
  return getDatabase().collection<DonationRequestDocument>(COLLECTION);
}

function mapDonationRequest(doc: DonationRequestDocument): DonationRequestDTO {
  return {
    id: doc._id.toHexString(),
    requesterId: doc.requesterId.toHexString(),
    requesterName: doc.requesterName,
    requesterEmail: doc.requesterEmail,
    recipientName: doc.recipientName,
    recipientDistrict: doc.recipientDistrict,
    recipientUpazila: doc.recipientUpazila,
    hospitalName: doc.hospitalName,
    fullAddress: doc.fullAddress,
    bloodGroup: doc.bloodGroup,
    donationDate: doc.donationDate.toISOString(),
    donationTime: doc.donationTime,
    requestMessage: doc.requestMessage,
    donationStatus: doc.donationStatus,
    donorId: doc.donorId ? doc.donorId.toHexString() : null,
    donorName: doc.donorName,
    donorEmail: doc.donorEmail,
    donatedAt: doc.donatedAt ? doc.donatedAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function mapPublicDonationRequest(
  doc: Pick<
    DonationRequestDocument,
    | "_id"
    | "recipientName"
    | "recipientDistrict"
    | "recipientUpazila"
    | "bloodGroup"
    | "donationDate"
    | "donationTime"
    | "donationStatus"
    | "createdAt"
  >
): PublicDonationRequestDTO {
  return {
    id: doc._id.toHexString(),
    recipientName: doc.recipientName,
    recipientDistrict: doc.recipientDistrict,
    recipientUpazila: doc.recipientUpazila,
    bloodGroup: doc.bloodGroup,
    donationDate: doc.donationDate.toISOString(),
    donationTime: doc.donationTime,
    donationStatus: "pending",
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function insertDonationRequest(
  data: Omit<DonationRequestDocument, "_id">
): Promise<DonationRequestDTO> {
  const collection = getCollection();
  const result = await collection.insertOne(data as DonationRequestDocument);
  return mapDonationRequest({ ...data, _id: result.insertedId });
}

export async function findPublicPendingRequests(
  pagination: PaginationParams
): Promise<{ items: PublicDonationRequestDTO[]; total: number }> {
  const collection = getCollection();
  const filter: Filter<DonationRequestDocument> = {
    donationStatus: "pending",
  };

  const [docs, total] = await Promise.all([
    collection
      .find(filter, {
        projection: {
          _id: 1,
          recipientName: 1,
          recipientDistrict: 1,
          recipientUpazila: 1,
          bloodGroup: 1,
          donationDate: 1,
          donationTime: 1,
          donationStatus: 1,
          createdAt: 1,
        },
      })
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    items: docs.map(mapPublicDonationRequest),
    total,
  };
}

export async function findDonationRequests(
  filter: { requesterId?: string; status?: DonationStatus },
  pagination: PaginationParams
): Promise<{ items: DonationRequestDTO[]; total: number }> {
  const collection = getCollection();
  const query: Filter<DonationRequestDocument> = {};

  if (filter.requesterId) {
    query.requesterId = parseObjectId(filter.requesterId, "requesterId");
  }
  if (filter.status) {
    query.donationStatus = filter.status;
  }

  const [docs, total] = await Promise.all([
    collection
      .find(query)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    items: docs.map(mapDonationRequest),
    total,
  };
}

export async function findDonationRequestById(
  id: string
): Promise<DonationRequestDTO | null> {
  const doc = await getCollection().findOne({
    _id: parseObjectId(id, "donationRequestId"),
  });
  return doc ? mapDonationRequest(doc) : null;
}

/**
 * Atomically claims a pending donation request so two donors cannot accept it simultaneously.
 */
export async function atomicAcceptDonationRequest(
  id: string,
  donor: { id: string; name: string; email: string }
): Promise<DonationRequestDTO | null> {
  const now = new Date();
  const updated = await getCollection().findOneAndUpdate(
    {
      _id: parseObjectId(id, "donationRequestId"),
      donationStatus: "pending",
    },
    {
      $set: {
        donationStatus: "inprogress",
        donorId: parseObjectId(donor.id, "donorId"),
        donorName: donor.name,
        donorEmail: donor.email,
        donatedAt: now,
        updatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  return updated ? mapDonationRequest(updated) : null;
}

export async function updateDonationRequestById(
  id: string,
  updates: UpdateDonationRequestInput
): Promise<DonationRequestDTO | null> {
  const setFields: Partial<DonationRequestDocument> = {
    updatedAt: new Date(),
  };

  if (updates.recipientName !== undefined) {
    setFields.recipientName = updates.recipientName;
  }
  if (updates.recipientDistrict !== undefined) {
    setFields.recipientDistrict = updates.recipientDistrict;
  }
  if (updates.recipientUpazila !== undefined) {
    setFields.recipientUpazila = updates.recipientUpazila;
  }
  if (updates.hospitalName !== undefined) {
    setFields.hospitalName = updates.hospitalName;
  }
  if (updates.fullAddress !== undefined) {
    setFields.fullAddress = updates.fullAddress;
  }
  if (updates.bloodGroup !== undefined) {
    setFields.bloodGroup = updates.bloodGroup;
  }
  if (updates.donationDate !== undefined) {
    setFields.donationDate = new Date(updates.donationDate);
  }
  if (updates.donationTime !== undefined) {
    setFields.donationTime = updates.donationTime;
  }
  if (updates.requestMessage !== undefined) {
    setFields.requestMessage = updates.requestMessage;
  }

  const updated = await getCollection().findOneAndUpdate(
    { _id: parseObjectId(id, "donationRequestId") },
    { $set: setFields },
    { returnDocument: "after" }
  );

  return updated ? mapDonationRequest(updated) : null;
}

export async function deleteDonationRequestById(id: string): Promise<boolean> {
  const result = await getCollection().deleteOne({
    _id: parseObjectId(id, "donationRequestId"),
  });
  return result.deletedCount === 1;
}

/**
 * Atomically transitions status from an expected current status (inprogress -> done | canceled).
 */
export async function atomicUpdateDonationStatus(
  id: string,
  expectedCurrentStatus: DonationStatus,
  nextStatus: DonationStatus
): Promise<DonationRequestDTO | null> {
  const updated = await getCollection().findOneAndUpdate(
    {
      _id: parseObjectId(id, "donationRequestId"),
      donationStatus: expectedCurrentStatus,
    },
    {
      $set: {
        donationStatus: nextStatus,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  return updated ? mapDonationRequest(updated) : null;
}
