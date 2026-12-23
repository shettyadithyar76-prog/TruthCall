import { randomInt } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { otpChallenges, users, type TruthCallDb } from "@truthcall/db";
import {
  normalizePhoneNumber,
  RequestEmailOtpSchema,
  RequestOtpSchema,
  VerifyOtpSchema,
  type CountryCode
} from "@truthcall/shared";
import type { EmailOtpProvider, OtpProvider } from "../services/otp.js";
import { sha256Hex } from "../services/cache.js";

export function registerAuthRoutes(
  app: FastifyInstance,
  db: TruthCallDb,
  otpProvider: OtpProvider,
  emailOtpProvider?: EmailOtpProvider,
  firebaseWebApiKey?: string
) {
  app.post("/v1/auth/otp/request", async (request, reply) => {
    const parsed = RequestOtpSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request", details: parsed.error.flatten() });
    }

    const normalized = normalizePhoneNumber(
      parsed.data.phone,
      parsed.data.defaultCountry as CountryCode | undefined
    );
    if (!normalized) {
      return reply.code(400).send({ error: "Invalid phone number" });
    }

    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.insert(otpChallenges).values({
      phoneE164: normalized.e164,
      codeHash: sha256Hex(code),
      expiresAt
    });

    try {
      await otpProvider.sendOtp(normalized.e164, code);
    } catch (err) {
      request.log.error(err, "SMS OTP delivery failed");
      return reply.code(502).send({
        error: err instanceof Error ? err.message : "SMS OTP delivery failed"
      });
    }

    return reply.send({
      ok: true,
      phoneE164: normalized.e164,
      expiresAt: expiresAt.toISOString()
    });
  });

  app.post("/v1/auth/otp/email/request", async (request, reply) => {
    const parsed = RequestEmailOtpSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid email OTP request", details: parsed.error.flatten() });
    }

    const normalized = normalizePhoneNumber(
      parsed.data.phone,
      parsed.data.defaultCountry as CountryCode | undefined
    );
    if (!normalized) {
      return reply.code(400).send({ error: "Invalid phone number" });
    }

    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.insert(otpChallenges).values({
      phoneE164: normalized.e164,
      codeHash: sha256Hex(code),
      expiresAt
    });

    if (emailOtpProvider) {
      try {
        await emailOtpProvider.sendEmailOtp(parsed.data.email, normalized.e164, code);
      } catch (err) {
        request.log.error(err, "Email OTP delivery failed");
        return reply.code(502).send({
          error: err instanceof Error ? err.message : "Email OTP delivery failed"
        });
      }
    } else {
      console.log(`[TruthCall Email OTP] ${parsed.data.email} (${normalized.e164}) -> ${code}`);
    }

    return reply.send({
      ok: true,
      email: parsed.data.email,
      phoneE164: normalized.e164,
      expiresAt: expiresAt.toISOString()
    });
  });

  app.post("/v1/auth/otp/verify", async (request, reply) => {
    const parsed = VerifyOtpSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid request", details: parsed.error.flatten() });
    }

    const normalized = normalizePhoneNumber(
      parsed.data.phone,
      parsed.data.defaultCountry as CountryCode | undefined
    );
    if (!normalized) {
      return reply.code(400).send({ error: "Invalid phone number" });
    }

    const [challenge] = await db
      .select()
      .from(otpChallenges)
      .where(
        and(
          eq(otpChallenges.phoneE164, normalized.e164),
          isNull(otpChallenges.verifiedAt),
          gt(otpChallenges.expiresAt, new Date())
        )
      )
      .orderBy(desc(otpChallenges.createdAt))
      .limit(1);

    if (!challenge || challenge.attempts >= 5) {
      return reply.code(401).send({ error: "OTP expired or max attempts exceeded" });
    }

    if (challenge.codeHash !== sha256Hex(parsed.data.code)) {
      await db
        .update(otpChallenges)
        .set({ attempts: challenge.attempts + 1 })
        .where(eq(otpChallenges.id, challenge.id));
      return reply.code(401).send({ error: "Incorrect OTP code" });
    }

    await db
      .update(otpChallenges)
      .set({ verifiedAt: new Date() })
      .where(eq(otpChallenges.id, challenge.id));

    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.phoneE164, normalized.e164))
      .limit(1);

    if (!user) {
      [user] = await db
        .insert(users)
        .values({ phoneE164: normalized.e164 })
        .returning();
    }

    const token = app.jwt.sign(
      { sub: user.id, phoneE164: user.phoneE164 },
      { expiresIn: "7d" }
    );

    return reply.send({
      token,
      user: {
        id: user.id,
        phoneE164: user.phoneE164,
        trustScore: user.trustScore
      }
    });
  });

  app.post<{ Body: { idToken?: string } }>("/v1/auth/firebase", async (request, reply) => {
    const idToken = request.body?.idToken?.trim();
    if (!idToken) {
      return reply.code(400).send({ error: "Missing Firebase idToken" });
    }
    if (!firebaseWebApiKey) {
      return reply.code(503).send({ error: "Firebase Phone Auth is not configured on the server" });
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8000)
      }
    );

    if (!verifyRes.ok) {
      const text = await verifyRes.text();
      return reply.code(401).send({ error: `Firebase token verification failed: ${text}` });
    }

    const verifyData = (await verifyRes.json()) as {
      users?: { phoneNumber?: string; email?: string; displayName?: string }[];
    };
    const fbUser = verifyData.users?.[0];
    const normalized = fbUser?.phoneNumber ? normalizePhoneNumber(fbUser.phoneNumber) : null;
    const email = fbUser?.email?.trim().toLowerCase() || null;

    if (!normalized && !email) {
      return reply.code(400).send({ error: "Firebase account does not have a valid email or phone number" });
    }

    let user: typeof users.$inferSelect | undefined;
    if (normalized) {
      [user] = await db
        .select()
        .from(users)
        .where(eq(users.phoneE164, normalized.e164))
        .limit(1);
    }
    if (!user && email) {
      [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
    }

    if (!user) {
      [user] = await db
        .insert(users)
        .values({
          phoneE164: normalized?.e164 ?? null,
          email
        })
        .returning();
    }

    const token = app.jwt.sign(
      { sub: user.id, phoneE164: user.phoneE164 ?? undefined, email: user.email ?? undefined },
      { expiresIn: "7d" }
    );

    return reply.send({
      token,
      user: {
        id: user.id,
        phoneE164: user.phoneE164,
        email: user.email,
        trustScore: user.trustScore
      }
    });
  });
}
