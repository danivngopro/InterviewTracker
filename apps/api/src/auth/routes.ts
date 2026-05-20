import { Router } from "express";
import { AppError } from "../common/app-error.js";
import { asyncHandler, validateBody } from "../common/http.js";
import type { Database } from "../db/database.js";
import { loginSchema, registerSchema } from "../processes/validators.js";
import { clearAuthCookie, hashPassword, requireAuth, setAuthCookie, signAuthToken, verifyPassword } from "./auth.js";
import { toPublicUser } from "../processes/types.js";
import type { AuthenticatedRequest } from "./auth.js";

export function createAuthRouter(database: Database, jwtSecret: string) {
  const router = Router();

  router.post(
    "/register",
    validateBody(registerSchema),
    asyncHandler(async (request, response) => {
      const existing = await database.findUserByEmail(request.body.email);
      if (existing) throw new AppError(409, "EMAIL_IN_USE", "An account with this email already exists.");
      const user = await database.createUser({
        email: request.body.email,
        passwordHash: await hashPassword(request.body.password)
      });
      setAuthCookie(response, signAuthToken(user.id, jwtSecret));
      response.status(201).json({ data: toPublicUser(user) });
    })
  );

  router.post(
    "/login",
    validateBody(loginSchema),
    asyncHandler(async (request, response) => {
      const user = await database.findUserByEmail(request.body.email);
      if (!user || !(await verifyPassword(request.body.password, user.passwordHash))) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
      }
      setAuthCookie(response, signAuthToken(user.id, jwtSecret));
      response.json({ data: toPublicUser(user) });
    })
  );

  router.post("/logout", (_request, response) => {
    clearAuthCookie(response);
    response.status(204).send();
  });

  router.get(
    "/me",
    requireAuth(database, jwtSecret),
    asyncHandler(async (request, response) => {
      response.json({ data: (request as AuthenticatedRequest).user });
    })
  );

  return router;
}
