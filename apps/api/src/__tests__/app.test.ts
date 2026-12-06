import { describe, expect, it } from "vitest";
import type { TruthCallDb } from "@truthcall/db";
import { buildApp } from "../createApp.js";
import { loadConfig } from "../config.js";
import { MemoryCacheClient } from "../services/cache.js";
import { ConsoleOtpProvider } from "../services/otp.js";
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
});
