import type { FastifyInstance } from "fastify";
import { and, desc, gte, gt } from "drizzle-orm";
import { spamAggregates, type TruthCallDb } from "@truthcall/db";

export function registerSyncRoutes(app: FastifyInstance, db: TruthCallDb) {
  app.get<{
    Querystring: { since?: string; minScore?: string; limit?: string };
  }>("/v1/sync/blocklist", async (request, reply) => {
    const minScore = Math.min(100, Math.max(1, Number(request.query.minScore ?? 70)));
    const limit = Math.min(5000, Math.max(1, Number(request.query.limit ?? 1000)));
    const sinceDate = request.query.since ? new Date(request.query.since) : null;

    if (sinceDate && Number.isNaN(sinceDate.getTime())) {
      return reply.code(400).send({ error: "Invalid 'since' ISO timestamp" });
    }

    const condition = sinceDate
      ? and(gte(spamAggregates.spamScore, minScore), gt(spamAggregates.updatedAt, sinceDate))
      : gte(spamAggregates.spamScore, minScore);

    const rows = await db
      .select({
        phoneE164: spamAggregates.phoneE164,
        spamScore: spamAggregates.spamScore,
        reportCount: spamAggregates.reportCount,
        topCategory: spamAggregates.topCategory,
        updatedAt: spamAggregates.updatedAt
      })
      .from(spamAggregates)
      .where(condition)
      .orderBy(desc(spamAggregates.updatedAt))
      .limit(limit);

    return reply.send({
      syncedAt: new Date().toISOString(),
      count: rows.length,
      items: rows
    });
  });
}
