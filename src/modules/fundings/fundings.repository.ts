import { getDatabase } from "../../config/db.js";
import type { PaginationParams } from "../../shared/utils/pagination.js";
import type { FundingDTO, FundingDocument } from "./fundings.types.js";

const COLLECTION = "fundings";

function getCollection() {
  return getDatabase().collection<FundingDocument>(COLLECTION);
}

/**
 * Returns only server-verified (paymentStatus: "succeeded") funding records (§11, SEC-05).
 */
export async function findVerifiedFundings(
  pagination: PaginationParams
): Promise<{ items: FundingDTO[]; total: number }> {
  const collection = getCollection();
  const filter = { paymentStatus: "succeeded" as const };

  const [docs, total] = await Promise.all([
    collection
      .find(filter, {
        projection: {
          _id: 1,
          contributorName: 1,
          amount: 1,
          currency: 1,
          provider: 1,
          paymentStatus: 1,
          fundingDate: 1,
        },
      })
      .sort({ fundingDate: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    items: docs.map((doc) => ({
      id: doc._id.toHexString(),
      contributorName: doc.contributorName,
      amount: doc.amount,
      currency: doc.currency,
      provider: doc.provider,
      paymentStatus: doc.paymentStatus,
      fundingDate: doc.fundingDate.toISOString(),
    })),
    total,
  };
}

export async function sumVerifiedFunding(): Promise<number> {
  const result = await getCollection()
    .aggregate<{ _id: null; total: number }>([
      { $match: { paymentStatus: "succeeded" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ])
    .toArray();

  return result[0]?.total ?? 0;
}
