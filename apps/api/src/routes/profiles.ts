import type { FastifyInstance, preHandlerHookHandler } from "fastify";
import { and, eq } from "drizzle-orm";
import { personalBlocklists, phoneProfiles, users, type TruthCallDb } from "@truthcall/db";
import {
  BlocklistEntrySchema,
  normalizePhoneNumber,
  SuggestNameSchema,
  UpdateProfileSchema,
  type CountryCode
} from "@truthcall/shared";
import type { CacheClient } from "../services/cache.js";

export function registerProfileRoutes(
  app: FastifyInstance,
  db: TruthCallDb,
  cache: CacheClient,
  requireAuth: preHandlerHookHandler
) {
  app.get("/v1/profiles/me", { preHandler: [requireAuth] }, async (request, reply) => {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, request.principal!.userId))
      .limit(1);

    if (!user) {
      return reply.code(404).send({ error: "User not found" });
    }

    const [profile] = await db
      .select()
      .from(phoneProfiles)
      .where(eq(phoneProfiles.phoneE164, user.phoneE164))
      .limit(1);

    return reply.send({
      phoneE164: user.phoneE164,
      profile: profile ?? null
    });
  });

  app.put("/v1/profiles/me", { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = UpdateProfileSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid profile", details: parsed.error.flatten() });
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, request.principal!.userId))
      .limit(1);

    if (!user) {
      return reply.code(404).send({ error: "User not found" });
    }

    const [saved] = await db
      .insert(phoneProfiles)
      .values({
        phoneE164: user.phoneE164,
        ownerUserId: user.id,
        displayName: parsed.data.displayName,
        isBusiness: parsed.data.isBusiness,
        businessCategory: parsed.data.businessCategory ?? null,
        isVerified: true,
        isUnlisted: false,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: phoneProfiles.phoneE164,
        set: {
          ownerUserId: user.id,
          displayName: parsed.data.displayName,
          isBusiness: parsed.data.isBusiness,
          businessCategory: parsed.data.businessCategory ?? null,
          isVerified: true,
          isUnlisted: false,
          updatedAt: new Date()
        }
      })
      .returning();

    await cache.del(`lookup:${user.phoneE164}`);
    return reply.send({ profile: saved });
  });

  app.post("/v1/profiles/unlist", { preHandler: [requireAuth] }, async (request, reply) => {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, request.principal!.userId))
      .limit(1);

    if (!user) {
      return reply.code(404).send({ error: "User not found" });
    }

    await db
      .insert(phoneProfiles)
      .values({
        phoneE164: user.phoneE164,
        ownerUserId: user.id,
        displayName: null,
        isVerified: false,
        isUnlisted: true,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: phoneProfiles.phoneE164,
        set: {
          displayName: null,
          isVerified: false,
          isUnlisted: true,
          updatedAt: new Date()
        }
      });

    await cache.del(`lookup:${user.phoneE164}`);
    return reply.send({ ok: true, unlisted: true, phoneE164: user.phoneE164 });
  });

  app.post("/v1/profiles/suggest", { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = SuggestNameSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid name suggestion", details: parsed.error.flatten() });
    }

    const normalized = normalizePhoneNumber(
      parsed.data.phone,
      parsed.data.defaultCountry as CountryCode | undefined
    );
    if (!normalized) {
      return reply.code(400).send({ error: "Invalid phone number" });
    }

    const [existing] = await db
      .select()
      .from(phoneProfiles)
      .where(eq(phoneProfiles.phoneE164, normalized.e164))
      .limit(1);

    if (existing?.isVerified || existing?.isUnlisted) {
      return reply.code(409).send({ error: "Number is verified or unlisted by its owner" });
    }

    const [saved] = await db
      .insert(phoneProfiles)
      .values({
        phoneE164: normalized.e164,
        displayName: parsed.data.displayName.trim(),
        isBusiness: parsed.data.isBusiness,
        businessCategory: parsed.data.isBusiness ? (parsed.data.businessCategory ?? null) : null,
        isVerified: false,
        isUnlisted: false,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: phoneProfiles.phoneE164,
        set: {
          displayName: parsed.data.displayName.trim(),
          isBusiness: parsed.data.isBusiness,
          businessCategory: parsed.data.isBusiness ? (parsed.data.businessCategory ?? null) : null,
          updatedAt: new Date()
        }
      })
      .returning();

    await cache.del(`lookup:${normalized.e164}`);
    return reply.code(201).send({ profile: saved });
  });

  app.get("/v1/blocklist", { preHandler: [requireAuth] }, async (request, reply) => {
    const entries = await db
      .select()
      .from(personalBlocklists)
      .where(eq(personalBlocklists.userId, request.principal!.userId));

    return reply.send({ items: entries });
  });

  app.post("/v1/blocklist", { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = BlocklistEntrySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid blocklist entry", details: parsed.error.flatten() });
    }

    const normalized = normalizePhoneNumber(
      parsed.data.phone,
      parsed.data.defaultCountry as CountryCode | undefined
    );
    if (!normalized) {
      return reply.code(400).send({ error: "Invalid phone number" });
    }

    const [entry] = await db
      .insert(personalBlocklists)
      .values({
        userId: request.principal!.userId,
        blockedE164: normalized.e164,
        label: parsed.data.label ?? null
      })
      .onConflictDoNothing()
      .returning();

    return reply.code(201).send({ item: entry ?? { blockedE164: normalized.e164 } });
  });

  app.delete<{ Params: { e164: string } }>(
    "/v1/blocklist/:e164",
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const target = decodeURIComponent(request.params.e164);
      await db
        .delete(personalBlocklists)
        .where(
          and(
            eq(personalBlocklists.userId, request.principal!.userId),
            eq(personalBlocklists.blockedE164, target)
          )
        );
      return reply.send({ ok: true });
    }
  );
}
