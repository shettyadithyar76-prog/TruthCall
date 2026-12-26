"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Copy, EyeOff, KeyRound, LogOut, Trash2, User, Webhook } from "lucide-react";
import { ApiError, apiFetch, getStoredToken, notifyAuthChanged, setStoredToken } from "@/lib/api";
import { HoldToConfirmButton, ProgressButton } from "@/components/MotionPrimitives";

interface BlocklistItem {
  id: string;
  blockedE164: string;
  label: string | null;
}

interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
}

interface WebhookItem {
  id: string;
  url: string;
  events: string[];
}

export default function DashboardPage() {
  const [hasToken, setHasToken] = useState(false);
  const [phoneE164, setPhoneE164] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [linkPhone, setLinkPhone] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isBusiness, setIsBusiness] = useState(false);
  const [businessCategory, setBusinessCategory] = useState("");
  const [isUnlisted, setIsUnlisted] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const [blocklist, setBlocklist] = useState<BlocklistItem[]>([]);
  const [newBlockPhone, setNewBlockPhone] = useState("");

  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);

  const [hooks, setHooks] = useState<WebhookItem[]>([]);
  const [newHookUrl, setNewHookUrl] = useState("");
  const [createdHookSecret, setCreatedHookSecret] = useState<string | null>(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    setHasToken(true);
    void loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const me = await apiFetch<{
        phoneE164: string | null;
        email?: string | null;
        profile: {
          displayName: string | null;
          isBusiness: boolean;
          businessCategory: string | null;
          isUnlisted: boolean;
        } | null;
      }>("/v1/profiles/me");
      setPhoneE164(me.phoneE164 ?? null);
      setEmail(me.email ?? null);
      setDisplayName(me.profile?.displayName ?? "");
      setIsBusiness(me.profile?.isBusiness ?? false);
      setBusinessCategory(me.profile?.businessCategory ?? "");
      setIsUnlisted(me.profile?.isUnlisted ?? false);

      const [bl, ks, wh] = await Promise.allSettled([
        apiFetch<{ items: BlocklistItem[] }>("/v1/blocklist"),
        apiFetch<{ keys: ApiKeyItem[] }>("/v1/keys"),
        apiFetch<{ webhooks: WebhookItem[] }>("/v1/webhooks")
      ]);
      if (bl.status === "fulfilled") setBlocklist(bl.value.items);
      if (ks.status === "fulfilled") setKeys(ks.value.keys);
      if (wh.status === "fulfilled") setHooks(wh.value.webhooks);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setStoredToken(null);
        setHasToken(false);
      } else {
        setStatus(err instanceof Error ? err.message : "Could not load dashboard data.");
      }
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setStatus(null);
    try {
      const res = await apiFetch<{ phoneE164?: string }>("/v1/profiles/me", {
        method: "PUT",
        body: JSON.stringify({
          displayName: displayName.trim(),
          isBusiness,
          businessCategory: isBusiness ? businessCategory.trim() || null : null,
          ...(!phoneE164 && linkPhone.trim() ? { phone: linkPhone.trim() } : {})
        })
      });
      if (res.phoneE164) {
        setPhoneE164(res.phoneE164);
        setLinkPhone("");
      }
      setIsUnlisted(false);
      notifyAuthChanged();
      setStatus("Caller ID profile updated and verified.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function unlistProfile() {
    setStatus(null);
    try {
      await apiFetch("/v1/profiles/unlist", { method: "POST" });
      setDisplayName("");
      setIsUnlisted(true);
      notifyAuthChanged();
      setStatus("Your number is now unlisted from public lookups.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Failed to unlist profile.");
    }
  }

  async function addBlock(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/v1/blocklist", {
      method: "POST",
      body: JSON.stringify({ phone: newBlockPhone, defaultCountry: "US" })
    });
    setNewBlockPhone("");
    await loadDashboard();
  }

  async function removeBlock(e164: string) {
    const prev = blocklist;
    setBlocklist((list) => list.filter((b) => b.blockedE164 !== e164));
    try {
      await apiFetch(`/v1/blocklist/${encodeURIComponent(e164)}`, { method: "DELETE" });
      setStatus(`Removed ${e164} from your blocklist.`);
    } catch (err) {
      setBlocklist(prev);
      setStatus(err instanceof Error ? err.message : "Failed to remove number.");
    }
  }

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ secret: string }>("/v1/keys", {
      method: "POST",
      body: JSON.stringify({ name: newKeyName })
    });
    setCreatedSecret(res.secret);
    setNewKeyName("");
    await loadDashboard();
  }

  async function revokeKey(id: string) {
    const prev = keys;
    setKeys((list) => list.filter((k) => k.id !== id));
    try {
      await apiFetch(`/v1/keys/${id}`, { method: "DELETE" });
    } catch (err) {
      setKeys(prev);
      setStatus(err instanceof Error ? err.message : "Failed to revoke API key.");
    }
  }

  async function createWebhook(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ signingSecret: string }>("/v1/webhooks", {
      method: "POST",
      body: JSON.stringify({
        url: newHookUrl,
        events: ["spam.threshold_reached", "report.created"]
      })
    });
    setCreatedHookSecret(res.signingSecret);
    setNewHookUrl("");
    await loadDashboard();
  }

  async function deleteWebhook(id: string) {
    const prev = hooks;
    setHooks((list) => list.filter((h) => h.id !== id));
    try {
      await apiFetch(`/v1/webhooks/${id}`, { method: "DELETE" });
    } catch (err) {
      setHooks(prev);
      setStatus(err instanceof Error ? err.message : "Failed to delete webhook.");
    }
  }

  async function copyText(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    setStatus(`${label} copied to clipboard.`);
  }

  if (!hasToken) {
    return (
      <div className="tc-card mx-auto max-w-md p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--tc-ink)]">Sign in required</h1>
        <p className="mt-2 text-sm text-[var(--tc-ink-2)]">
          Authenticate with your phone number to manage your Caller ID profile, blocklist, and API keys.
        </p>
        <Link
          href="/login"
          className="tc-btn tc-sharp mt-5 inline-block rounded-full bg-[var(--tc-accent)] px-6 py-2.5 text-sm font-medium text-[var(--tc-accent-ink)] hover:opacity-90 transition-opacity"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--tc-ink)]">TruthCall Dashboard</h1>
          <p className="tabular-nums text-sm text-[var(--tc-ink-muted)]">Signed in as {phoneE164}</p>
        </div>
        <button
          onClick={() => {
            setStoredToken(null);
            setHasToken(false);
          }}
          className="tc-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--tc-ink-2)] hover:text-[var(--tc-ink)]"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      {status && (
        <div className="rounded-xl border border-[var(--tc-accent)]/25 bg-[var(--tc-accent)]/12 px-4 py-2.5 text-sm font-medium text-[var(--tc-accent)]">
          {status}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={saveProfile} className="tc-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--tc-accent)]/12 text-sm font-bold text-[var(--tc-accent)]">
                {displayName.trim() ? (
                  displayName
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? "")
                    .join("")
                ) : (
                  <User className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-[var(--tc-ink)]">
                  {displayName.trim() || "TruthCall Member"}
                </h2>
                <p className="tabular-nums text-xs text-[var(--tc-ink-muted)]">
                  {phoneE164 || email || "No phone linked"}
                </p>
              </div>
            </div>
            {isUnlisted ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--tc-surface-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--tc-ink-2)]">
                <EyeOff className="h-3.5 w-3.5" /> Unlisted
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--tc-accent)]/12 px-2.5 py-1 text-xs font-semibold text-[var(--tc-accent)]">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified
              </span>
            )}
          </div>
          {!phoneE164 && (
            <input
              type="text"
              value={linkPhone}
              onChange={(e) => setLinkPhone(e.target.value)}
              placeholder="Link your phone number (e.g. +91 98765 43210)"
              className="tabular-nums w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)] focus:border-[var(--tc-accent)] focus:outline-none"
              required
            />
          )}
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Public display name"
            className="w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)] focus:border-[var(--tc-accent)] focus:outline-none"
            required
          />
          <label className="flex items-center gap-2 text-sm text-[var(--tc-ink-2)]">
            <input
              type="checkbox"
              checked={isBusiness}
              onChange={(e) => setIsBusiness(e.target.checked)}
            />
            Business / Organization number
          </label>
          {isBusiness && (
            <input
              type="text"
              value={businessCategory}
              onChange={(e) => setBusinessCategory(e.target.value)}
              placeholder="Business category (e.g. Delivery, Support)"
              className="w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)]"
            />
          )}
          <div className="flex gap-3">
            <ProgressButton
              type="submit"
              loading={savingProfile}
              loadingLabel="Saving..."
              className="tc-btn flex-1 rounded-xl bg-[var(--tc-accent)] py-2.5 text-sm font-semibold text-[var(--tc-accent-ink)] hover:opacity-90 disabled:opacity-60"
            >
              Save Profile
            </ProgressButton>
            <HoldToConfirmButton
              onConfirm={unlistProfile}
              holdingLabel="Hold to Unlist..."
              className="tc-btn rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100"
            >
              Unlist Me
            </HoldToConfirmButton>
          </div>
        </form>

        <div className="tc-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-[var(--tc-ink)]">Personal Blocklist</h2>
          <form onSubmit={addBlock} className="flex gap-2">
            <input
              type="text"
              value={newBlockPhone}
              onChange={(e) => setNewBlockPhone(e.target.value)}
              placeholder="+1 800 555 0199"
              className="tabular-nums flex-1 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)] focus:border-[var(--tc-accent)] focus:outline-none"
              required
            />
            <button
              type="submit"
              className="tc-btn rounded-xl bg-[var(--tc-accent)] px-4 py-2 text-sm font-semibold text-[var(--tc-accent-ink)] hover:opacity-90"
            >
              Block
            </button>
          </form>
          <ul className="space-y-2 text-sm text-[var(--tc-ink)]">
            {blocklist.length === 0 && (
              <li className="text-xs text-[var(--tc-ink-muted)]">No numbers in your personal blocklist yet.</li>
            )}
            {blocklist.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3.5 py-2"
              >
                <span className="tabular-nums font-medium">{item.blockedE164}</span>
                <HoldToConfirmButton
                  onConfirm={() => removeBlock(item.blockedE164)}
                  holdingLabel="Hold..."
                  className="rounded-lg px-2 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </HoldToConfirmButton>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="tc-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--tc-ink)]">
            <KeyRound className="h-4 w-4 text-[var(--tc-accent)]" /> API Keys
          </h2>
          <form onSubmit={createKey} className="flex gap-2">
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name (e.g. Home Assistant)"
              className="flex-1 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)]"
              required
            />
            <button
              type="submit"
              className="tc-btn rounded-xl bg-[var(--tc-accent)] px-4 py-2 text-sm font-semibold text-[var(--tc-accent-ink)] hover:opacity-90"
            >
              Create
            </button>
          </form>
          {createdSecret && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 p-3 font-mono text-xs text-emerald-800 dark:text-emerald-300">
              <span className="break-all">Copy now: {createdSecret}</span>
              <button
                type="button"
                onClick={() => copyText(createdSecret, "API key")}
                className="shrink-0 rounded-lg bg-[var(--tc-surface)] px-2.5 py-1 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <ul className="space-y-2 text-xs text-[var(--tc-ink)]">
            {keys.map((k) => (
              <li
                key={k.id}
                className="flex items-center justify-between rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3.5 py-2.5"
              >
                <span>
                  <strong className="font-semibold">{k.name}</strong> —{" "}
                  <span className="font-mono text-[var(--tc-ink-muted)]">{k.keyPrefix}...</span>
                </span>
                <button
                  type="button"
                  onClick={() => revokeKey(k.id)}
                  className="font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700"
                >
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="tc-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--tc-ink)]">
            <Webhook className="h-4 w-4 text-[var(--tc-accent)]" /> Webhooks
          </h2>
          <form onSubmit={createWebhook} className="flex gap-2">
            <input
              type="url"
              value={newHookUrl}
              onChange={(e) => setNewHookUrl(e.target.value)}
              placeholder="https://example.com/webhooks/truthcall"
              className="flex-1 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)]"
              required
            />
            <button
              type="submit"
              className="tc-btn rounded-xl bg-[var(--tc-accent)] px-4 py-2 text-sm font-semibold text-[var(--tc-accent-ink)] hover:opacity-90"
            >
              Add
            </button>
          </form>
          {createdHookSecret && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 p-3 font-mono text-xs text-emerald-800 dark:text-emerald-300">
              <span className="break-all">Signing secret: {createdHookSecret}</span>
              <button
                type="button"
                onClick={() => copyText(createdHookSecret, "Webhook secret")}
                className="shrink-0 rounded-lg bg-[var(--tc-surface)] px-2.5 py-1 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <ul className="space-y-2 text-xs text-[var(--tc-ink)]">
            {hooks.map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3.5 py-2.5"
              >
                <span className="break-all">
                  <strong className="font-medium">{h.url}</strong>{" "}
                  <span className="text-[var(--tc-ink-muted)]">({h.events.join(", ")})</span>
                </span>
                <button
                  type="button"
                  onClick={() => deleteWebhook(h.id)}
                  className="shrink-0 font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
