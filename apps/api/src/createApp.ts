import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import type { TruthCallDb } from "@truthcall/db";
import type { AppConfig } from "./config.js";
import type { CacheClient } from "./services/cache.js";
import type { LookupEnrichmentProvider } from "./services/enrichment.js";
import { createEmailOtpProvider, type EmailOtpProvider, type OtpProvider } from "./services/otp.js";
import { createAuthGuard } from "./plugins/auth.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerLookupRoutes } from "./routes/lookup.js";
import { registerReportRoutes } from "./routes/reports.js";
import { registerProfileRoutes } from "./routes/profiles.js";
import { registerSyncRoutes } from "./routes/sync.js";
import { registerIntegrationRoutes } from "./routes/integrations.js";
import { registerCommunityRoutes } from "./routes/community.js";

export interface BuildAppDeps {
  config: AppConfig;
  db: TruthCallDb;
  cache: CacheClient;
  otpProvider: OtpProvider;
  emailOtpProvider?: EmailOtpProvider;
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

  const requireAuth = createAuthGuard(deps.db);

  const emailOtpProvider = deps.emailOtpProvider ?? createEmailOtpProvider(deps.config);

  async function registerAllRoutes(instance: FastifyInstance) {
    instance.get("/health", async () => ({ ok: true, service: "truthcall-api" }));
    registerAuthRoutes(
      instance,
      deps.db,
      deps.otpProvider,
      emailOtpProvider,
      deps.config.firebaseWebApiKey
    );
    registerLookupRoutes(instance, deps.db, deps.cache, deps.enrichmentProvider);
    registerReportRoutes(instance, deps.db, deps.cache, requireAuth);
    registerProfileRoutes(instance, deps.db, deps.cache, requireAuth);
    registerSyncRoutes(instance, deps.db);
    registerIntegrationRoutes(instance, deps.db, requireAuth);
    registerCommunityRoutes(instance, deps.db);
  }

  // Register at root (local/mobile) and under /api (Vercel Services rewrite)
  await app.register(registerAllRoutes);
  await app.register(registerAllRoutes, { prefix: "/api" });

  return app;
}
