import type { ObjectId } from "mongodb";

export const PAYMENT_PROVIDERS = ["sslcommerz", "stripe"] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export const PAYMENT_STATUSES = [
  "initiated",
  "pending",
  "succeeded",
  "failed",
  "canceled",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface FundingDocument {
  _id: ObjectId;
  userId: ObjectId;
  contributorName: string;
  contributorEmail: string;
  amount: number;
  currency: "BDT" | "USD";
  provider: PaymentProvider;
  transactionId: string;
  gatewaySessionId: string | null;
  paymentStatus: PaymentStatus;
  verifiedAt: Date | null;
  fundingDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface FundingDTO {
  id: string;
  contributorName: string;
  amount: number;
  currency: "BDT" | "USD";
  provider: PaymentProvider;
  paymentStatus: PaymentStatus;
  fundingDate: string;
}

export interface PaymentCheckoutRequest {
  transactionId: string;
  amount: number;
  currency: "BDT" | "USD";
  customerName: string;
  customerEmail: string;
}

export interface PaymentCheckoutResponse {
  gatewayUrl: string;
  gatewaySessionId: string;
}

export interface PaymentGatewayProvider {
  readonly provider: PaymentProvider;
  initiateCheckout(
    input: PaymentCheckoutRequest
  ): Promise<PaymentCheckoutResponse>;
}
