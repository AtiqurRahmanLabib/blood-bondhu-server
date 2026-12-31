export const DONATION_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;

export type DonationStatus = (typeof DONATION_STATUSES)[number];

/**
 * Statuses allowed via PATCH /api/v1/donation-requests/:id/status.
 * Only transitions from `inprogress` -> `done` | `canceled` are permitted (§5.1).
 * `pending` -> `inprogress` must go through POST /:id/donate so donor info is recorded atomically (§10).
 */
export const ALLOWED_STATUS_TRANSITIONS: Record<
  DonationStatus,
  readonly DonationStatus[]
> = {
  pending: [],
  inprogress: ["done", "canceled"],
  done: [],
  canceled: [],
};

export function canTransitionDonationStatus(
  from: DonationStatus,
  to: DonationStatus
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}
