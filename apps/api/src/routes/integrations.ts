import { randomBytes } from "node:crypto";
import type { FastifyInstance, preHandlerHookHandler } from "fastify";
import { and, eq, isNull } from "drizzle-orm";
import { apiKeys, webhooks, type TruthCallDb } from "@truthcall/db";
import { CreateApiKeySchema, CreateWebhookSchema } from "@truthcall/shared";
import { sha256Hex } from "../services/cache.js";

export function registerIntegrationRoutes(
  app: FastifyInstance,
  db: TruthCallDb,
  requireAuth: preHandlerHookHandler
) {
  app.get("/v1/keys", { preHandler: [requireAuth] }, async (request, reply) => {
    const rows = await db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        keyPrefix: apiKeys.keyPrefix,
        lastUsedAt: apiKeys.lastUsedAt,
        createdAt: apiKeys.createdAt
      })
      .from(apiKeys)
      .where(and(eq(apiKeys.userId, request.principal!.userId), isNull(apiKeys.revokedAt)));

    return reply.send({ keys: rows });
  });

  app.post("/v1/keys", { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = CreateApiKeySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid API key request", details: parsed.error.flatten() });
    }

    const rawSecret = `tc_live_${randomBytes(24).toString("hex")}`;
    const keyPrefix = rawSecret.slice(0, 14);

    const [created] = await db
      .insert(apiKeys)
      .values({
        userId: request.principal!.userId,
        name: parsed.data.name,
        keyPrefix,
        keyHash: sha256Hex(rawSecret)
      })
      .returning({
        id: apiKeys.id,
        name: apiKeys.name,
        keyPrefix: apiKeys.keyPrefix,
        createdAt: apiKeys.createdAt
      });

    return reply.code(201).send({
      key: created,
      secret: rawSecret
    });
  });

  app.delete<{ Params: { id: string } }>(
    "/v1/keys/:id",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      await db
        .update(apiKeys)
        .set({ revokedAt: new Date() })
        .where(and(eq(apiKeys.id, request.params.id), eq(apiKeys.userId, request.principal!.userId)));

      return reply.send({ ok: true });
    }
  );

  app.get("/v1/webhooks", { preHandler: [requireAuth] }, async (request, reply) => {
    const rows = await db
      .select({
        id: webhooks.id,
        url: webhooks.url,
        events: webhooks.events,
        isActive: webhooks.isActive,
        createdAt: webhooks.createdAt
      })
      .from(webhooks)
      .where(eq(webhooks.userId, request.principal!.userId));

    return reply.send({ webhooks: rows });
  });

  app.post("/v1/webhooks", { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = CreateWebhookSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid webhook", details: parsed.error.flatten() });
    }

    const signingSecret = `whsec_${randomBytes(24).toString("hex")}`;

    const [created] = await db
      .insert(webhooks)
      .values({
        userId: request.principal!.userId,
        url: parsed.data.url,
        secretHash: signingSecret,
        events: parsed.data.events
      })
      .returning({
        id: webhooks.id,
        url: webhooks.url,
        events: webhooks.events,
        isActive: webhooks.isActive,
        createdAt: webhooks.createdAt
      });

    return reply.code(201).send({
      webhook: created,
      signingSecret
    });
  });

  app.delete<{ Params: { id: string } }>(
    "/v1/webhooks/:id",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      await db
        .delete(webhooks)
        .where(and(eq(webhooks.id, request.params.id), eq(webhooks.userId, request.principal!.userId)));

      return reply.send({ ok: true });
    }
  );
}
