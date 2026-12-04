import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { phoneProfiles, spamAggregates, type TruthCallDb } from "@truthcall/db";
import {
  normalizePhoneNumber,
  type CountryCode,
  type LookupResponse,
  type SpamCategory
} from "@truthcall/shared";
import type { CacheClient } from "../services/cache.js";
import { NoopEnrichmentProvider, type LookupEnrichmentProvider } from "../services/enrichment.js";

export function registerLookupRoutes(
  app: FastifyInstance,
  db: TruthCallDb,
  cache: CacheClient,
  enrichment: LookupEnrichmentProvider = new NoopEnrichmentProvider()
) {
  app.get<{
    Params: { number: string };
    Querystring: { country?: string };
  }>("/v1/lookup/:number", async (request, reply) => {
    const normalized = normalizePhoneNumber(
      decodeURIComponent(request.params.number),
      request.query.country as CountryCode | undefined
    );

    if (!normalized) {
      return reply.code(400).send({ error: "Invalid phone number" });
    }

    const cacheKey = `lookup:${normalized.e164}`;
    const cached = await cache.getJson<LookupResponse>(cacheKey);
    if (cached) {
      return reply.send(cached);
    }

    const [profile] = await db
      .select()
      .from(phoneProfiles)
      .where(eq(phoneProfiles.phoneE164, normalized.e164))
      .limit(1);

    const [aggregate] = await db
      .select()
      .from(spamAggregates)
      .where(eq(spamAggregates.phoneE164, normalized.e164))
      .limit(1);

    const isUnlisted = profile?.isUnlisted ?? false;
    const enriched =
      !isUnlisted && !profile?.displayName
        ? await enrichment.enrich(normalized.e164)
        : null;

    const response: LookupResponse = {
      e164: normalized.e164,
      country: normalized.country ?? null,
      unlisted: isUnlisted,
      displayName: isUnlisted ? null : (profile?.displayName ?? enriched?.callerName ?? null),
      isVerified: isUnlisted ? false : (profile?.isVerified ?? false),
      isBusiness: isUnlisted ? false : (profile?.isBusiness ?? false),
      businessCategory: isUnlisted ? null : (profile?.businessCategory ?? null),
      carrier: isUnlisted ? null : (enriched?.carrier ?? null),
      lineType: isUnlisted ? null : (enriched?.lineType ?? null),
      spamScore: aggregate?.spamScore ?? 0,
      reportCount: aggregate?.reportCount ?? 0,
      topCategory: (aggregate?.topCategory as SpamCategory | null) ?? null,
      lastReportedAt: aggregate?.lastReportedAt ? aggregate.lastReportedAt.toISOString() : null
    };

    await cache.setJson(cacheKey, response, 60);
    return reply.send(response);
  });
}
