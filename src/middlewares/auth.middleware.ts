import { Request, Response, NextFunction } from "express";
import { jwtHelpers } from "../utils/jwtHelpers";
import AppError from "../utils/AppError";

const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new AppError(401, "Unauthorized: token not found");
  }

  let token = authHeader;
  if (authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7);
  }
  token = token.trim();

  if (!token) {
    throw new AppError(401, "Unauthorized: token not found");
  }

  let decoded;
  try {
    decoded = jwtHelpers.verifyToken(token);
  } catch {
    throw new AppError(401, "Unauthorized: invalid or expired token");
  }

  if (typeof decoded === "string" || !decoded.id || !decoded.role) {
    throw new AppError(401, "Unauthorized: invalid token");
  }

  req.user = {
    id: Number(decoded.id),
    role: String(decoded.role),
  };

  next();
};

const authorizedRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "Forbidden: you don't have access");
    }
    next();
  };
};

export const authMiddleware = { verifyToken, authorizedRoles };
