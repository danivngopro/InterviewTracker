import { Router } from "express";
import { AppError } from "../common/app-error.js";
import { asyncHandler, validateBody } from "../common/http.js";
import type { Database } from "../db/database.js";
import { updateStageSchema } from "../processes/validators.js";
import type { AuthenticatedRequest } from "../auth/auth.js";

export function createStagesRouter(database: Database) {
  const router = Router();

  router.patch(
    "/:stageId",
    validateBody(updateStageSchema),
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const updated = await database.updateStage(userId, request.params.stageId, request.body);
      if (!updated) throw new AppError(404, "NOT_FOUND", "Interview stage was not found.");
      response.json({ data: updated });
    })
  );

  router.delete(
    "/:stageId",
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const deleted = await database.deleteStage(userId, request.params.stageId);
      if (!deleted) throw new AppError(404, "NOT_FOUND", "Interview stage was not found.");
      response.status(204).send();
    })
  );

  return router;
}
