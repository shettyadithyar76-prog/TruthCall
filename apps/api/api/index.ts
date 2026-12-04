import type { IncomingMessage, ServerResponse } from "node:http";
import { createDb } from "@truthcall/db";
import { loadConfig } from "../src/config.js";
import { buildApp } from "../src/app.js";
import { MemoryCacheClient } from "../src/services/cache.js";
import { createEnrichmentProvider } from "../src/services/enrichment.js";
import { createOtpProvider } from "../src/services/otp.js";

let appPromise: ReturnType<typeof buildApp> | null = null;

async function getApp() {
  if (!appPromise) {
    const config = loadConfig();
    const { db } = createDb(config.databaseUrl);
    appPromise = buildApp({
      config,
      db,
      cache: new MemoryCacheClient(),
      otpProvider: createOtpProvider(config),
      enrichmentProvider: createEnrichmentProvider(config)
    });
  }
  const app = await appPromise;
  await app.ready();
  return app;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  app.server.emit("request", req, res);
}
