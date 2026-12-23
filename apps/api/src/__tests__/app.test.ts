import { describe, expect, it } from "vitest";
import type { TruthCallDb } from "@truthcall/db";
import { buildApp } from "../createApp.js";
import { loadConfig } from "../config.js";
import { MemoryCacheClient } from "../services/cache.js";
import { AndroidSmsGatewayOtpProvider, ConsoleOtpProvider, createOtpProvider } from "../services/otp.js";
import { signWebhookPayload } from "../services/webhooks.js";

describe("TruthCall API", () => {
  it("responds to /health and validates lookup/auth inputs", async () => {
    const app = await buildApp({
      config: loadConfig(),
      db: {} as TruthCallDb,
      cache: new MemoryCacheClient(),
      otpProvider: new ConsoleOtpProvider()
    });

    const health = await app.inject({ method: "GET", url: "/health" });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ ok: true, service: "truthcall-api" });

    const apiHealth = await app.inject({ method: "GET", url: "/api/health" });
    expect(apiHealth.statusCode).toBe(200);
    expect(apiHealth.json()).toEqual({ ok: true, service: "truthcall-api" });

    const invalidLookup = await app.inject({ method: "GET", url: "/v1/lookup/not-a-number" });
    expect(invalidLookup.statusCode).toBe(400);

    const unauthReport = await app.inject({
      method: "POST",
      url: "/v1/reports",
      payload: { phone: "+14155552671", category: "scam" }
    });
    expect(unauthReport.statusCode).toBe(401);

    const unauthSuggest = await app.inject({
      method: "POST",
      url: "/v1/profiles/suggest",
      payload: { phone: "+14155552671", displayName: "Community Tag" }
    });
    expect(unauthSuggest.statusCode).toBe(401);

    const invalidEmailOtp = await app.inject({
      method: "POST",
      url: "/v1/auth/otp/email/request",
      payload: { email: "not-an-email", phone: "+14155552671" }
    });
    expect(invalidEmailOtp.statusCode).toBe(400);

    const missingFirebaseToken = await app.inject({
      method: "POST",
      url: "/v1/auth/firebase",
      payload: {}
    });
    expect(missingFirebaseToken.statusCode).toBe(400);

    await app.close();
  });

  it("caches JSON values in MemoryCacheClient and signs webhooks deterministically", async () => {
    const cache = new MemoryCacheClient();
    await cache.setJson("k1", { spamScore: 42 }, 60);
    expect(await cache.getJson<{ spamScore: number }>("k1")).toEqual({ spamScore: 42 });
    await cache.del("k1");
    expect(await cache.getJson("k1")).toBeNull();

    const sig1 = signWebhookPayload("whsec_test", '{"event":"report.created"}');
    const sig2 = signWebhookPayload("whsec_test", '{"event":"report.created"}');
    expect(sig1).toBe(sig2);
    expect(sig1).toHaveLength(64);
  });

  it("enriches lookup responses from external provider when cache/DB have no profile", async () => {
    const emptySelectChain = {
      from: () => ({
        where: () => ({
          limit: async () => []
        })
      })
    };
    const mockDb = { select: () => emptySelectChain } as unknown as TruthCallDb;

    const app = await buildApp({
      config: loadConfig(),
      db: mockDb,
      cache: new MemoryCacheClient(),
      otpProvider: new ConsoleOtpProvider(),
      enrichmentProvider: {
        enrich: async () => ({ carrier: "Verizon Wireless", lineType: "mobile", callerName: "External Caller" })
      }
    });

    const res = await app.inject({ method: "GET", url: "/v1/lookup/%2B14155550100" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.displayName).toBe("External Caller");
    expect(body.carrier).toBe("Verizon Wireless");
    expect(body.lineType).toBe("mobile");

    await app.close();
  });

  it("returns merged and filtered community feed items from GET /v1/community/feed", async () => {
    let callCount = 0;
    const mockDb = {
      select: () => {
        callCount += 1;
        if (callCount === 1) {
          return {
            from: () => ({
              where: () => ({
                orderBy: () => ({
                  limit: async () => [
                    {
                      phoneE164: "+14155550111",
                      displayName: "Acme Courier",
                      isBusiness: true,
                      businessCategory: "Delivery",
                      isVerified: false,
                      updatedAt: new Date("2026-12-06T12:00:00Z")
                    }
                  ]
                })
              })
            })
          };
        }
        return {
          from: () => ({
            leftJoin: () => ({
              orderBy: () => ({
                limit: async () => [
                  {
                    id: "rep-1",
                    phoneE164: "+18005550199",
                    category: "scam",
                    comment: "Fake bank KYC",
                    createdAt: new Date("2026-12-06T12:05:00Z"),
                    spamScore: 84,
                    reportCount: 6
                  }
                ]
              })
            })
          })
        };
      }
    } as unknown as TruthCallDb;

    const app = await buildApp({
      config: loadConfig(),
      db: mockDb,
      cache: new MemoryCacheClient(),
      otpProvider: new ConsoleOtpProvider()
    });

    const res = await app.inject({ method: "GET", url: "/v1/community/feed?filter=all" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.count).toBe(2);
    expect(body.items[0].kind).toBe("spam");
    expect(body.items[1].kind).toBe("named");
    expect(body.items[1].displayName).toBe("Acme Courier");

    await app.close();
  });

  it("selects AndroidSmsGatewayOtpProvider when SMS gateway credentials are configured", () => {
    const base = loadConfig();
    expect(createOtpProvider({ ...base, smsGatewayUsername: undefined, smsGatewayPassword: undefined })).toBeInstanceOf(ConsoleOtpProvider);
    expect(createOtpProvider({ ...base, smsGatewayUsername: "u1", smsGatewayPassword: "p1" })).toBeInstanceOf(AndroidSmsGatewayOtpProvider);
  });

  it("supports POST /v1/lookup/batch with validation and deduplication", async () => {
    let queryCount = 0;
    const mockDb = {
      select: () => {
        queryCount += 1;
        return {
          from: () => ({
            where: async () =>
              queryCount === 1
                ? [
                    {
                      phoneE164: "+14155550111",
                      displayName: "Acme Bank",
                      isVerified: true,
                      isBusiness: true,
                      businessCategory: "Finance",
                      isUnlisted: false
                    }
                  ]
                : [
                    {
                      phoneE164: "+18005550199",
                      spamScore: 88,
                      reportCount: 9,
                      topCategory: "scam",
                      lastReportedAt: new Date("2026-12-20T00:00:00Z")
                    }
                  ]
          })
        };
      }
    } as unknown as TruthCallDb;

    const app = await buildApp({
      config: loadConfig(),
      db: mockDb,
      cache: new MemoryCacheClient(),
      otpProvider: new ConsoleOtpProvider()
    });

    const tooMany = await app.inject({
      method: "POST",
      url: "/v1/lookup/batch",
      payload: { numbers: Array.from({ length: 51 }, (_, i) => `+1415555${String(i).padStart(4, "0")}`) }
    });
    expect(tooMany.statusCode).toBe(400);

    const res = await app.inject({
      method: "POST",
      url: "/v1/lookup/batch",
      payload: { numbers: ["+14155550111", "+1 415 555 0111", "+18005550199", "invalid"] }
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Object.keys(body.results)).toHaveLength(2);
    expect(body.results["+14155550111"].displayName).toBe("Acme Bank");
    expect(body.results["+18005550199"].spamScore).toBe(88);

    await app.close();
  });
});
