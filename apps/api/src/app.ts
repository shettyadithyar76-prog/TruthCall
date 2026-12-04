import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import type { TruthCallDb } from "@truthcall/db";
import type { AppConfig } from "./config.js";
import type { CacheClient } from "./services/cache.js";
import type { LookupEnrichmentProvider } from "./services/enrichment.js";
import type { OtpProvider } from "./services/otp.js";
import { createAuthGuard } from "./plugins/auth.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerLookupRoutes } from "./routes/lookup.js";
import { registerReportRoutes } from "./routes/reports.js";
import { registerProfileRoutes } from "./routes/profiles.js";
import { registerSyncRoutes } from "./routes/sync.js";
import { registerIntegrationRoutes } from "./routes/integrations.js";

export interface BuildAppDeps {
  config: AppConfig;
  db: TruthCallDb;
  cache: CacheClient;
  otpProvider: OtpProvider;
  enrichmentProvider?: LookupEnrichmentProvider;
}

export async function buildApp(deps: BuildAppDeps) {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });
  await app.register(jwt, { secret: deps.config.jwtSecret });
  await app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute"
  });

  app.get("/health", async () => ({ ok: true, service: "truthcall-api" }));

  const requireAuth = createAuthGuard(deps.db);

  registerAuthRoutes(app, deps.db, deps.otpProvider);
  registerLookupRoutes(app, deps.db, deps.cache, deps.enrichmentProvider);
  registerReportRoutes(app, deps.db, deps.cache, requireAuth);
  registerProfileRoutes(app, deps.db, deps.cache, requireAuth);
  registerSyncRoutes(app, deps.db);
  registerIntegrationRoutes(app, deps.db, requireAuth);

  return app;
}
