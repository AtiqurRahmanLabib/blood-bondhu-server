import type { ObjectId } from "mongodb";
import type { BloodGroup } from "../../shared/constants/bloodGroups.js";
import type { DonationStatus } from "../../shared/constants/donationStatus.js";

export interface DonationRequestDocument {
  _id: ObjectId;
  requesterId: ObjectId;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: Date;
  donationTime: string;
  requestMessage: string;
  donationStatus: DonationStatus;
  donorId: ObjectId | null;
  donorName: string | null;
  donorEmail: string | null;
  donatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Safe public projection for GET /api/v1/donation-requests/public (§9, SEC-07).
 * Excludes requesterEmail, fullAddress, requestMessage, and donor details.
 */
export interface PublicDonationRequestDTO {
  id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  donationStatus: "pending";
  createdAt: string;
}

export interface DonationRequestDTO {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  donationStatus: DonationStatus;
  donorId: string | null;
  donorName: string | null;
  donorEmail: string | null;
  donatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
