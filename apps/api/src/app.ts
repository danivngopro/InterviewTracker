import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Database } from "./db/database.js";
import { InMemoryDatabase } from "./db/in-memory-database.js";
import { errorHandler, notFound } from "./common/http.js";
import { createAuthRouter } from "./auth/routes.js";
import { requireAuth } from "./auth/auth.js";
import { createProcessesRouter } from "./processes/routes.js";
import { createStagesRouter } from "./stages/routes.js";
import { createSettingsRouter } from "./settings/routes.js";

export interface AppOptions {
  database?: Database;
  jwtSecret?: string;
}

export function createApp(options: AppOptions = {}) {
  const database = options.database ?? new InMemoryDatabase();
  const jwtSecret = options.jwtSecret ?? process.env.JWT_SECRET ?? "development-secret-change-me";
  const corsOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(pinoHttp({ enabled: process.env.NODE_ENV !== "test" && process.env.VITEST !== "true" }));

  app.get("/api/health", (_request, response) => {
    response.json({ data: { status: "ok" } });
  });
  app.use("/api/auth", createAuthRouter(database, jwtSecret));
  app.use("/api/processes", requireAuth(database, jwtSecret), createProcessesRouter(database));
  app.use("/api/stages", requireAuth(database, jwtSecret), createStagesRouter(database));
  app.use("/api/settings", requireAuth(database, jwtSecret), createSettingsRouter(database));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
