import "express";
import type { BloodGroup } from "../shared/constants/bloodGroups.js";
import type { UserRole, UserStatus } from "../shared/constants/roles.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  bloodGroup: BloodGroup | null;
  district: string | null;
  upazila: string | null;
  role: UserRole;
  status: UserStatus;
}

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      user?: AuthenticatedUser;
    }
  }
}

export {};
