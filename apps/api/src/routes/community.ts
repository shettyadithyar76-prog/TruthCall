import type { FastifyInstance } from "fastify";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { phoneProfiles, spamAggregates, spamReports, type TruthCallDb } from "@truthcall/db";

export interface CommunityFeedItem {
  id: string;
  kind: "named" | "spam";
  phoneE164: string;
  displayName: string | null;
  isBusiness: boolean;
  businessCategory: string | null;
  isVerified: boolean;
  category: string | null;
  comment: string | null;
  spamScore: number | null;
  reportCount: number | null;
  createdAt: string;
}

export function registerCommunityRoutes(app: FastifyInstance, db: TruthCallDb) {
  app.get<{
    Querystring: { filter?: string; q?: string; limit?: string };
  }>("/v1/community/feed", async (request, reply) => {
    const rawFilter = request.query.filter ?? "all";
    const filter = rawFilter === "named" || rawFilter === "spam" ? rawFilter : "all";
    const query = (request.query.q ?? "").trim().toLowerCase();
    const limit = Math.min(50, Math.max(1, Number(request.query.limit ?? 30) || 30));

    const items: CommunityFeedItem[] = [];

    if (filter === "all" || filter === "named") {
      const profiles = await db
        .select({
          phoneE164: phoneProfiles.phoneE164,
          displayName: phoneProfiles.displayName,
          isBusiness: phoneProfiles.isBusiness,
          businessCategory: phoneProfiles.businessCategory,
          isVerified: phoneProfiles.isVerified,
          updatedAt: phoneProfiles.updatedAt
        })
        .from(phoneProfiles)
        .where(and(eq(phoneProfiles.isUnlisted, false), isNotNull(phoneProfiles.displayName)))
        .orderBy(desc(phoneProfiles.updatedAt))
        .limit(limit);

      for (const p of profiles) {
        if (!p.displayName) continue;
        items.push({
          id: `named:${p.phoneE164}`,
          kind: "named",
          phoneE164: p.phoneE164,
          displayName: p.displayName,
          isBusiness: p.isBusiness,
          businessCategory: p.businessCategory,
          isVerified: p.isVerified,
          category: null,
          comment: null,
          spamScore: null,
          reportCount: null,
          createdAt: p.updatedAt.toISOString()
        });
      }
    }

    if (filter === "all" || filter === "spam") {
      const reports = await db
        .select({
          id: spamReports.id,
          phoneE164: spamReports.phoneE164,
          category: spamReports.category,
          comment: spamReports.comment,
          createdAt: spamReports.createdAt,
          spamScore: spamAggregates.spamScore,
          reportCount: spamAggregates.reportCount
        })
        .from(spamReports)
        .leftJoin(spamAggregates, eq(spamReports.phoneE164, spamAggregates.phoneE164))
        .orderBy(desc(spamReports.createdAt))
        .limit(limit);

      for (const r of reports) {
        items.push({
          id: `spam:${r.id}`,
          kind: "spam",
          phoneE164: r.phoneE164,
          displayName: null,
          isBusiness: false,
          businessCategory: null,
          isVerified: false,
          category: r.category,
          comment: r.comment,
          spamScore: r.spamScore ?? 0,
          reportCount: r.reportCount ?? 1,
          createdAt: r.createdAt.toISOString()
        });
      }
    }

    const filtered = query
      ? items.filter((item) =>
          [item.phoneE164, item.displayName, item.businessCategory, item.category, item.comment]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(query))
        )
      : items;

    filtered.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return reply.send({
      count: Math.min(filtered.length, limit),
      items: filtered.slice(0, limit)
    });
  });
}
