import type { FastifyInstance, preHandlerHookHandler } from "fastify";
import { and, eq, gte } from "drizzle-orm";
import { spamAggregates, spamReports, users, type TruthCallDb } from "@truthcall/db";
import {
  computeSpamReputation,
  CreateReportSchema,
  normalizePhoneNumber,
  type CountryCode,
  type SpamCategory
} from "@truthcall/shared";
import type { CacheClient } from "../services/cache.js";
import { dispatchWebhooks } from "../services/webhooks.js";

const HIGH_SPAM_THRESHOLD = 70;

export function registerReportRoutes(
  app: FastifyInstance,
  db: TruthCallDb,
  cache: CacheClient,
  requireAuth: preHandlerHookHandler
) {
  app.post("/v1/reports", { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = CreateReportSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid report", details: parsed.error.flatten() });
    }

    const normalized = normalizePhoneNumber(
      parsed.data.phone,
      parsed.data.defaultCountry as CountryCode | undefined
    );
    if (!normalized) {
      return reply.code(400).send({ error: "Invalid phone number" });
    }

    const userId = request.principal!.userId;
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [recentDuplicate] = await db
      .select({ id: spamReports.id })
      .from(spamReports)
      .where(
        and(
          eq(spamReports.phoneE164, normalized.e164),
          eq(spamReports.reporterUserId, userId),
          gte(spamReports.createdAt, oneDayAgo)
        )
      )
      .limit(1);

    if (recentDuplicate) {
      return reply.code(429).send({ error: "You already reported this number in the last 24 hours" });
    }

    const [reporter] = await db
      .select({ trustScore: users.trustScore })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const weight = reporter?.trustScore ?? 1.0;

    await db.insert(spamReports).values({
      phoneE164: normalized.e164,
      reporterUserId: userId,
      category: parsed.data.category,
      comment: parsed.data.comment ?? null,
      weight
    });

    const allReports = await db
      .select({
        weight: spamReports.weight,
        category: spamReports.category,
        createdAt: spamReports.createdAt
      })
      .from(spamReports)
      .where(eq(spamReports.phoneE164, normalized.e164));

    const summary = computeSpamReputation(
      allReports.map((r) => ({
        weight: r.weight,
        category: r.category as SpamCategory,
        createdAt: r.createdAt
      }))
    );

    const [previousAggregate] = await db
      .select({ spamScore: spamAggregates.spamScore })
      .from(spamAggregates)
      .where(eq(spamAggregates.phoneE164, normalized.e164))
      .limit(1);

    await db
      .insert(spamAggregates)
      .values({
        phoneE164: normalized.e164,
        spamScore: summary.spamScore,
        reportCount: summary.reportCount,
        topCategory: summary.topCategory,
        lastReportedAt: summary.lastReportedAt,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: spamAggregates.phoneE164,
        set: {
          spamScore: summary.spamScore,
          reportCount: summary.reportCount,
          topCategory: summary.topCategory,
          lastReportedAt: summary.lastReportedAt,
          updatedAt: new Date()
        }
      });

    await cache.del(`lookup:${normalized.e164}`);

    void dispatchWebhooks(db, "report.created", {
      phoneE164: normalized.e164,
      category: parsed.data.category,
      spamScore: summary.spamScore
    });

    if ((previousAggregate?.spamScore ?? 0) < HIGH_SPAM_THRESHOLD && summary.spamScore >= HIGH_SPAM_THRESHOLD) {
      void dispatchWebhooks(db, "spam.threshold_reached", {
        phoneE164: normalized.e164,
        spamScore: summary.spamScore,
        topCategory: summary.topCategory
      });
    }

    return reply.code(201).send({
      phoneE164: normalized.e164,
      spamScore: summary.spamScore,
      reportCount: summary.reportCount,
      topCategory: summary.topCategory
    });
  });
}
