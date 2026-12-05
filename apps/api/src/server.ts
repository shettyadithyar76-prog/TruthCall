import { createDb } from "@truthcall/db";
import { loadConfig } from "./config.js";
import { buildApp } from "./createApp.js";
import { MemoryCacheClient } from "./services/cache.js";
import { createEnrichmentProvider } from "./services/enrichment.js";
import { createOtpProvider } from "./services/otp.js";

const config = loadConfig();
const { db, client } = createDb(config.databaseUrl);
const cache = new MemoryCacheClient();
const otpProvider = createOtpProvider(config);
const enrichmentProvider = createEnrichmentProvider(config);
const app = await buildApp({ config, db, cache, otpProvider, enrichmentProvider });

if (!process.env.VERCEL) {
  const shutdown = async () => {
    await app.close();
    await client.end();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

await app.listen({ port: config.port, host: config.host });

export default app;
