import { Router } from "express";
import { AppError } from "../common/app-error.js";
import { asyncHandler, validateBody } from "../common/http.js";
import type { AuthenticatedRequest } from "../auth/auth.js";
import type { Database } from "../db/database.js";
import { updateSettingsSchema } from "../processes/validators.js";

export function createSettingsRouter(database: Database) {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const settings = await database.getUserSettings(userId);
      if (!settings) throw new AppError(404, "NOT_FOUND", "User settings were not found.");
      response.json({ data: settings });
    })
  );

  router.patch(
    "/",
    validateBody(updateSettingsSchema),
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const settings = await database.updateUserSettings(userId, request.body);
      if (!settings) throw new AppError(404, "NOT_FOUND", "User settings were not found.");
      response.json({ data: settings });
    })
  );

  return router;
}
