import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { webhooks, type TruthCallDb } from "@truthcall/db";
import type { WebhookEvent } from "@truthcall/shared";

export function signWebhookPayload(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export async function dispatchWebhooks(
  db: TruthCallDb,
  event: WebhookEvent,
  data: Record<string, unknown>
): Promise<void> {
  const activeHooks = await db.select().from(webhooks).where(eq(webhooks.isActive, true));
  const matching = activeHooks.filter((hook) => hook.events.includes(event));
  if (matching.length === 0) return;

  const body = JSON.stringify({
    event,
    timestamp: new Date().toISOString(),
    data
  });

  await Promise.allSettled(
    matching.map(async (hook) => {
      const signature = signWebhookPayload(hook.secretHash, body);
      await fetch(hook.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-TruthCall-Event": event,
          "X-TruthCall-Signature": `sha256=${signature}`
        },
        body,
        signal: AbortSignal.timeout(5000)
      });
    })
  );
}
