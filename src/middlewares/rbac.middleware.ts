import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../shared/constants/roles.js";
import { ForbiddenError, UnauthorizedError } from "../shared/errors/AppError.js";

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError("Insufficient permissions for this action"));
      return;
    }

    next();
  };
}

export function requireActiveUser(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }

  if (req.user.status !== "active") {
    next(new ForbiddenError("Your account is blocked from this action"));
    return;
  }

  next();
}
