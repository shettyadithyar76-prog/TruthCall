import type { FastifyInstance } from "fastify";
import { eq, inArray } from "drizzle-orm";
import { phoneProfiles, spamAggregates, type TruthCallDb } from "@truthcall/db";
import {
  BatchLookupRequestSchema,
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

  app.post("/v1/lookup/batch", async (request, reply) => {
    const parsed = BatchLookupRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid batch lookup payload", details: parsed.error.flatten() });
    }

    const defaultCountry = parsed.data.country as CountryCode | undefined;
    const normalizedMap = new Map<string, string | null>();
    for (const raw of parsed.data.numbers) {
      const n = normalizePhoneNumber(raw, defaultCountry);
      if (n && !normalizedMap.has(n.e164)) {
        normalizedMap.set(n.e164, n.country ?? null);
      }
    }

    const results: Record<string, LookupResponse> = {};
    const misses: string[] = [];

    for (const e164 of normalizedMap.keys()) {
      const cached = await cache.getJson<LookupResponse>(`lookup:${e164}`);
      if (cached) {
        results[e164] = cached;
      } else {
        misses.push(e164);
      }
    }

    if (misses.length > 0) {
      const profiles = await db
        .select()
        .from(phoneProfiles)
        .where(inArray(phoneProfiles.phoneE164, misses));
      const aggregates = await db
        .select()
        .from(spamAggregates)
        .where(inArray(spamAggregates.phoneE164, misses));

      const profileByPhone = new Map(profiles.map((p) => [p.phoneE164, p]));
      const aggregateByPhone = new Map(aggregates.map((a) => [a.phoneE164, a]));

      for (const e164 of misses) {
        const profile = profileByPhone.get(e164);
        const aggregate = aggregateByPhone.get(e164);
        const isUnlisted = profile?.isUnlisted ?? false;

        const response: LookupResponse = {
          e164,
          country: normalizedMap.get(e164) ?? null,
          unlisted: isUnlisted,
          displayName: isUnlisted ? null : (profile?.displayName ?? null),
          isVerified: isUnlisted ? false : (profile?.isVerified ?? false),
          isBusiness: isUnlisted ? false : (profile?.isBusiness ?? false),
          businessCategory: isUnlisted ? null : (profile?.businessCategory ?? null),
          carrier: null,
          lineType: null,
          spamScore: aggregate?.spamScore ?? 0,
          reportCount: aggregate?.reportCount ?? 0,
          topCategory: (aggregate?.topCategory as SpamCategory | null) ?? null,
          lastReportedAt: aggregate?.lastReportedAt ? aggregate.lastReportedAt.toISOString() : null
        };

        await cache.setJson(`lookup:${e164}`, response, 60);
        results[e164] = response;
      }
    }

    return reply.send({ results });
  });
}
