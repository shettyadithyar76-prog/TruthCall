import { createDb } from "@truthcall/db";
import {
  buildApp,
  loadConfig,
  MemoryCacheClient,
  createEnrichmentProvider,
  createOtpProvider
} from "@truthcall/api";

export const dynamic = "force-dynamic";

let appPromise: ReturnType<typeof buildApp> | null = null;

function getApp() {
  if (!appPromise) {
    const config = loadConfig();
    const { db, client } = createDb(config.databaseUrl);
    appPromise = (async () => {
      // Idempotent schema update for Google Sign-In (nullable phone_e164 + unique email)
      await client`ALTER TABLE users ALTER COLUMN phone_e164 DROP NOT NULL`.catch(() => {});
      await client`ALTER TABLE users ADD COLUMN IF NOT EXISTS email text UNIQUE`.catch(() => {});
      // One-time guarded cleanup of legacy phone-only verified users
      await client`CREATE TABLE IF NOT EXISTS _truthcall_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`.catch(() => {});
      const [ran] = await client`SELECT 1 FROM _truthcall_migrations WHERE id = 'wipe_phone_only_users_v1'`.catch(() => []);
      if (!ran) {
        await client`
          UPDATE phone_profiles
          SET owner_user_id = NULL, is_verified = false
          WHERE owner_user_id IN (
            SELECT id FROM users WHERE phone_e164 IS NOT NULL AND email IS NULL
          )
        `.catch(() => {});
        await client`DELETE FROM users WHERE phone_e164 IS NOT NULL AND email IS NULL`.catch(() => {});
        await client`INSERT INTO _truthcall_migrations (id) VALUES ('wipe_phone_only_users_v1') ON CONFLICT DO NOTHING`.catch(() => {});
      }
      return buildApp({
        config,
        db,
        cache: new MemoryCacheClient(),
        otpProvider: createOtpProvider(config),
        enrichmentProvider: createEnrichmentProvider(config)
      });
    })();
  }
  return appPromise;
}

async function handle(request: Request) {
  const app = await getApp();
  const url = new URL(request.url);
  const body =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : Buffer.from(await request.arrayBuffer());

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "content-length") {
      headers[key] = value;
    }
  });

  const res = await app.inject({
    method: request.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS",
    url: `${url.pathname}${url.search}`,
    headers,
    payload: body
  });

  const responseHeaders = new Headers();
  for (const [key, value] of Object.entries(res.headers)) {
    const lower = key.toLowerCase();
    if (lower === "transfer-encoding" || lower === "connection" || value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) responseHeaders.append(key, item);
    } else {
      responseHeaders.set(key, String(value));
    }
  }

  return new Response(new Uint8Array(res.rawPayload), {
    status: res.statusCode,
    headers: responseHeaders
  });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
