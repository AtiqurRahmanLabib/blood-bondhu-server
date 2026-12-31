import type { Filter } from "mongodb";
import { getDatabase } from "../../config/db.js";
import type { BloodGroup } from "../../shared/constants/bloodGroups.js";
import type { PaginationParams } from "../../shared/utils/pagination.js";

export interface PublicDonorDTO {
  id: string;
  name: string;
  image: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
}

interface DonorUserDocument {
  _id: { toHexString(): string };
  name: string;
  image?: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: string;
  status: string;
}

/**
 * Searches active donors only and never exposes passwords, sessions, emails,
 * or internal authentication fields.
 */
export async function searchActiveDonors(
  filter: {
    bloodGroup?: BloodGroup;
    district?: string;
    upazila?: string;
  },
  pagination: PaginationParams
): Promise<{ items: PublicDonorDTO[]; total: number }> {
  const collection = getDatabase().collection<DonorUserDocument>("user");

  const query: Filter<DonorUserDocument> = {
    role: "donor",
    status: "active",
  };

  if (filter.bloodGroup) {
    query.bloodGroup = filter.bloodGroup;
  }
  if (filter.district) {
    query.district = {
      $regex: `^${escapeRegex(filter.district)}$`,
      $options: "i",
    };
  }
  if (filter.upazila) {
    query.upazila = {
      $regex: `^${escapeRegex(filter.upazila)}$`,
      $options: "i",
    };
  }

  const [docs, total] = await Promise.all([
    collection
      .find(query, {
        projection: {
          _id: 1,
          name: 1,
          image: 1,
          bloodGroup: 1,
          district: 1,
          upazila: 1,
        },
      })
      .sort({ name: 1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    items: docs.map((doc) => ({
      id: doc._id.toHexString(),
      name: doc.name,
      image: doc.image ?? null,
      bloodGroup: doc.bloodGroup,
      district: doc.district,
      upazila: doc.upazila,
    })),
    total,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
