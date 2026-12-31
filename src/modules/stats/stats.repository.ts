import { getDatabase } from "../../config/db.js";
import type { BloodGroup } from "../../shared/constants/bloodGroups.js";
import type { DonationStatus } from "../../shared/constants/donationStatus.js";
import { sumVerifiedFunding } from "../fundings/fundings.repository.js";

export interface StatsOverviewDTO {
  totalDonors: number;
  totalFunding: number;
  totalDonationRequests: number;
  statusBreakdown: Record<DonationStatus, number>;
  bloodGroupBreakdown: Partial<Record<BloodGroup, number>>;
}

export async function getOverviewStatistics(): Promise<StatsOverviewDTO> {
  const db = getDatabase();
  const users = db.collection("user");
  const donationRequests = db.collection("donationRequests");

  const [
    totalDonors,
    totalFunding,
    totalDonationRequests,
    statusAgg,
    bloodGroupAgg,
  ] = await Promise.all([
    users.countDocuments({ role: "donor" }),
    sumVerifiedFunding(),
    donationRequests.countDocuments({}),
    donationRequests
      .aggregate<{ _id: DonationStatus; count: number }>([
        { $group: { _id: "$donationStatus", count: { $sum: 1 } } },
      ])
      .toArray(),
    donationRequests
      .aggregate<{ _id: BloodGroup; count: number }>([
        { $group: { _id: "$bloodGroup", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const statusBreakdown: Record<DonationStatus, number> = {
    pending: 0,
    inprogress: 0,
    done: 0,
    canceled: 0,
  };

  for (const row of statusAgg) {
    if (row._id in statusBreakdown) {
      statusBreakdown[row._id] = row.count;
    }
  }

  const bloodGroupBreakdown: Partial<Record<BloodGroup, number>> = {};
  for (const row of bloodGroupAgg) {
    bloodGroupBreakdown[row._id] = row.count;
  }

  return {
    totalDonors,
    totalFunding,
    totalDonationRequests,
    statusBreakdown,
    bloodGroupBreakdown,
  };
}
