import { Router } from "express";
import { AppError } from "../common/app-error.js";
import { asyncHandler, validateBody } from "../common/http.js";
import type { Database } from "../db/database.js";
import { createProcessSchema, createStageSchema, reorderStagesSchema, updateProcessSchema } from "./validators.js";
import type { AuthenticatedRequest } from "../auth/auth.js";

export function createProcessesRouter(database: Database) {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      response.json({ data: await database.listProcesses(userId) });
    })
  );

  router.post(
    "/",
    validateBody(createProcessSchema),
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const created = await database.createProcess({ userId, ...request.body });
      response.status(201).json({ data: created });
    })
  );

  router.get(
    "/:processId",
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const process = await database.findProcessById(userId, request.params.processId);
      if (!process) throw new AppError(404, "NOT_FOUND", "Interview process was not found.");
      response.json({ data: process });
    })
  );

  router.patch(
    "/:processId",
    validateBody(updateProcessSchema),
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const updated = await database.updateProcess(userId, request.params.processId, request.body);
      if (!updated) throw new AppError(404, "NOT_FOUND", "Interview process was not found.");
      response.json({ data: updated });
    })
  );

  router.delete(
    "/:processId",
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const deleted = await database.deleteProcess(userId, request.params.processId);
      if (!deleted) throw new AppError(404, "NOT_FOUND", "Interview process was not found.");
      response.status(204).send();
    })
  );

  router.post(
    "/:processId/stages",
    validateBody(createStageSchema),
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const stage = await database.createStage(userId, request.params.processId, request.body);
      if (!stage) throw new AppError(404, "NOT_FOUND", "Interview process was not found.");
      response.status(201).json({ data: stage });
    })
  );

  router.patch(
    "/:processId/stages/reorder",
    validateBody(reorderStagesSchema),
    asyncHandler(async (request, response) => {
      const userId = (request as AuthenticatedRequest).user.id;
      const process = await database.reorderStages(userId, request.params.processId, request.body.stageIds);
      if (!process) throw new AppError(404, "NOT_FOUND", "Interview process or stages were not found.");
      response.json({ data: process });
    })
  );

  return router;
}
