import type { FastifyReply, FastifyRequest } from "fastify";
import { and, eq, isNull } from "drizzle-orm";
import { apiKeys, type TruthCallDb } from "@truthcall/db";
import { sha256Hex } from "../services/cache.js";

export interface AuthenticatedPrincipal {
  userId: string;
  phoneE164?: string;
  email?: string;
  via: "jwt" | "api_key";
}

declare module "fastify" {
  interface FastifyRequest {
    principal?: AuthenticatedPrincipal;
  }
}

export function createAuthGuard(db: TruthCallDb) {
  return async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
    const apiKeyHeader = request.headers["x-api-key"];
    if (typeof apiKeyHeader === "string" && apiKeyHeader.length > 0) {
      const hash = sha256Hex(apiKeyHeader);
      const [keyRecord] = await db
        .select()
        .from(apiKeys)
        .where(and(eq(apiKeys.keyHash, hash), isNull(apiKeys.revokedAt)))
        .limit(1);

      if (!keyRecord) {
        return reply.code(401).send({ error: "Invalid or revoked API key" });
      }

      await db
        .update(apiKeys)
        .set({ lastUsedAt: new Date() })
        .where(eq(apiKeys.id, keyRecord.id));

      request.principal = { userId: keyRecord.userId, via: "api_key" };
      return;
    }

    try {
      const payload = await request.jwtVerify<{ sub: string; phoneE164?: string; email?: string }>();
      request.principal = {
        userId: payload.sub,
        phoneE164: payload.phoneE164,
        email: payload.email,
        via: "jwt"
      };
    } catch {
      return reply.code(401).send({ error: "Authentication required" });
    }
  };
}
