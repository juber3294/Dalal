import type { NextFunction, Request, Response } from "express";
import { Roles, type RoleName } from "../types/domain.js";
import { ApiError } from "../utils/api-error.js";
import { verifyAccessToken } from "../utils/tokens.js";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required", "AUTH_REQUIRED");
  }

  try {
    const payload = verifyAccessToken(header.slice(7));
    req.user = {
      id: payload.sub,
      role: payload.role as RoleName,
      dalalId: payload.dalalId,
      farmerId: payload.farmerId,
      buyerId: payload.buyerId
    };
    next();
  } catch {
    // jwt.verify throws JsonWebTokenError/TokenExpiredError, neither of which the global error
    // handler recognizes — without this, a bad/expired token surfaces as a 500, not a 401.
    throw new ApiError(401, "Invalid or expired access token", "INVALID_ACCESS_TOKEN");
  }
}

export function allowRoles(...roles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || (req.user.role !== Roles.SUPER_ADMIN && !roles.includes(req.user.role))) {
      throw new ApiError(403, "You do not have permission to access this resource", "FORBIDDEN");
    }
    next();
  };
}
