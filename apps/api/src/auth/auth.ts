import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import type { Database } from "../db/database.js";
import type { PublicUser } from "../processes/types.js";
import { AppError } from "../common/app-error.js";
import { toPublicUser } from "../processes/types.js";

export interface AuthenticatedRequest extends Request {
  user: PublicUser;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(userId: string, jwtSecret: string) {
  return jwt.sign({ sub: userId }, jwtSecret, { expiresIn: "7d" });
}

export function setAuthCookie(response: Response, token: string) {
  response.cookie("it_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  });
}

export function clearAuthCookie(response: Response) {
  response.clearCookie("it_session", { path: "/" });
}

export function requireAuth(database: Database, jwtSecret: string) {
  return async (request: Request, _response: Response, next: NextFunction) => {
    const token = request.cookies?.it_session;
    if (!token) return next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));

    try {
      const payload = jwt.verify(token, jwtSecret);
      const userId = typeof payload === "object" && payload && typeof payload.sub === "string" ? payload.sub : null;
      if (!userId) return next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
      const user = await database.findUserById(userId);
      if (!user) return next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
      (request as AuthenticatedRequest).user = toPublicUser(user);
      return next();
    } catch {
      return next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
    }
  };
}
