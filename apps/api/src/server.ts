import { Redis } from "ioredis";
import { createDb } from "@truthcall/db";
import { loadConfig } from "./config.js";
import { buildApp } from "./app.js";
import { MemoryCacheClient, RedisCacheClient, type CacheClient } from "./services/cache.js";
import { createEnrichmentProvider } from "./services/enrichment.js";
import { createOtpProvider } from "./services/otp.js";

async function main() {
  const config = loadConfig();
  const { db, client } = createDb(config.databaseUrl);

  let cache: CacheClient;
  let redis: Redis | null = null;
  try {
    redis = new Redis(config.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 2 });
    await redis.connect();
    cache = new RedisCacheClient(redis);
  } catch (err) {
    console.warn("Redis unavailable, falling back to in-memory cache:", err);
    cache = new MemoryCacheClient();
  }

  const otpProvider = createOtpProvider(config);
  const enrichmentProvider = createEnrichmentProvider(config);
  const app = await buildApp({ config, db, cache, otpProvider, enrichmentProvider });

  const shutdown = async () => {
    await app.close();
    await client.end();
    if (redis) await redis.quit();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await app.listen({ port: config.port, host: config.host });
}

main().catch((err) => {
  console.error("Fatal API startup error:", err);
  process.exit(1);
});
