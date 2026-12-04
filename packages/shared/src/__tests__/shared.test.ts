import { describe, expect, it } from "vitest";
import { analyzeSmsSpam, computeSpamReputation, normalizePhoneNumber } from "../index.js";

describe("normalizePhoneNumber", () => {
  it("normalizes national numbers with a default country", () => {
    const res = normalizePhoneNumber("(415) 555-2671", "US");
    expect(res).not.toBeNull();
    expect(res?.e164).toBe("+14155552671");
    expect(res?.country).toBe("US");
  });

  it("normalizes international E.164 numbers without a default country", () => {
    const res = normalizePhoneNumber("+91 98765 43210");
    expect(res).not.toBeNull();
    expect(res?.e164).toBe("+919876543210");
    expect(res?.country).toBe("IN");
  });

  it("returns null for invalid numbers", () => {
    expect(normalizePhoneNumber("not-a-phone", "US")).toBeNull();
    expect(normalizePhoneNumber("123", "US")).toBeNull();
  });
});

describe("computeSpamReputation", () => {
  it("returns zero score for empty reports", () => {
    const res = computeSpamReputation([]);
    expect(res.spamScore).toBe(0);
    expect(res.reportCount).toBe(0);
    expect(res.topCategory).toBeNull();
  });

  it("decays older reports and caps score at 100", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const recent = new Date("2026-05-31T00:00:00Z");
    const old = new Date("2026-01-01T00:00:00Z");

    const res = computeSpamReputation(
      [
        { weight: 1, category: "scam", createdAt: recent },
        { weight: 1, category: "telemarketer", createdAt: old }
      ],
      now
    );

    expect(res.topCategory).toBe("scam");
    expect(res.spamScore).toBeGreaterThan(15);
    expect(res.spamScore).toBeLessThanOrEqual(100);

    const capped = computeSpamReputation(
      Array.from({ length: 12 }, () => ({ weight: 1, category: "robocall" as const, createdAt: recent })),
      now
    );
    expect(capped.spamScore).toBe(100);
  });
});

describe("analyzeSmsSpam", () => {
  it("flags phishing/prize SMS with suspicious links as spam", () => {
    const res = analyzeSmsSpam("Congratulations! Claim your prize at https://bit.ly/fake-win");
    expect(res.verdict).toBe("spam");
    expect(res.riskScore).toBeGreaterThanOrEqual(60);
    expect(res.matchedSignals.length).toBeGreaterThanOrEqual(2);
  });

  it("marks normal conversational SMS as safe", () => {
    const res = analyzeSmsSpam("Hey, are we still meeting at 6pm?");
    expect(res.verdict).toBe("safe");
    expect(res.riskScore).toBe(0);
    expect(res.matchedSignals).toEqual([]);
  });
});
