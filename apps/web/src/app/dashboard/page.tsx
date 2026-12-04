"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Copy, EyeOff, KeyRound, LogOut, Trash2, Webhook } from "lucide-react";
import { apiFetch, getStoredToken, setStoredToken } from "@/lib/api";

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
  const [phoneE164, setPhoneE164] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isBusiness, setIsBusiness] = useState(false);
  const [businessCategory, setBusinessCategory] = useState("");
  const [isUnlisted, setIsUnlisted] = useState(false);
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
        phoneE164: string;
        profile: {
          displayName: string | null;
          isBusiness: boolean;
          businessCategory: string | null;
          isUnlisted: boolean;
        } | null;
      }>("/v1/profiles/me");
      setPhoneE164(me.phoneE164);
      setDisplayName(me.profile?.displayName ?? "");
      setIsBusiness(me.profile?.isBusiness ?? false);
      setBusinessCategory(me.profile?.businessCategory ?? "");
      setIsUnlisted(me.profile?.isUnlisted ?? false);

      const bl = await apiFetch<{ items: BlocklistItem[] }>("/v1/blocklist");
      setBlocklist(bl.items);

      const ks = await apiFetch<{ keys: ApiKeyItem[] }>("/v1/keys");
      setKeys(ks.keys);

      const wh = await apiFetch<{ webhooks: WebhookItem[] }>("/v1/webhooks");
      setHooks(wh.webhooks);
    } catch {
      setStoredToken(null);
      setHasToken(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/v1/profiles/me", {
      method: "PUT",
      body: JSON.stringify({
        displayName,
        isBusiness,
        businessCategory: isBusiness ? businessCategory || null : null
      })
    });
    setIsUnlisted(false);
    setStatus("Caller ID profile updated and verified.");
  }

  async function unlistProfile() {
    await apiFetch("/v1/profiles/unlist", { method: "POST" });
    setDisplayName("");
    setIsUnlisted(true);
    setStatus("Your number is now unlisted from public lookups.");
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
    await apiFetch(`/v1/blocklist/${encodeURIComponent(e164)}`, { method: "DELETE" });
    await loadDashboard();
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
    await apiFetch(`/v1/keys/${id}`, { method: "DELETE" });
    await loadDashboard();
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
    await apiFetch(`/v1/webhooks/${id}`, { method: "DELETE" });
    await loadDashboard();
  }

  async function copyText(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    setStatus(`${label} copied to clipboard.`);
  }

  if (!hasToken) {
    return (
      <div className="tc-card mx-auto max-w-md p-8 text-center">
        <h1 className="text-xl font-bold text-[#0d253d]">Sign in required</h1>
        <p className="mt-2 text-sm text-[#425466]">
          Authenticate with your phone number to manage your Caller ID profile, blocklist, and API keys.
        </p>
        <Link
          href="/login"
          className="tc-btn mt-5 inline-block rounded-xl bg-[#0087FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0070D6]"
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
          <h1 className="text-2xl font-bold text-[#0d253d]">TruthCall Dashboard</h1>
          <p className="tabular-nums text-sm text-[#697386]">Signed in as {phoneE164}</p>
        </div>
        <button
          onClick={() => {
            setStoredToken(null);
            setHasToken(false);
          }}
          className="tc-btn inline-flex items-center gap-1.5 rounded-xl border border-[#e3e8ee] bg-white px-3.5 py-2 text-xs font-semibold text-[#425466] hover:text-[#0d253d]"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      {status && (
        <div className="rounded-xl border border-[#0087FF]/25 bg-[#eef5ff] px-4 py-2.5 text-sm font-medium text-[#0070D6]">
          {status}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={saveProfile} className="tc-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0d253d]">Opt-In Caller ID Profile</h2>
            {isUnlisted ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#425466]">
                <EyeOff className="h-3.5 w-3.5" /> Unlisted
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0087FF]/10 px-2.5 py-1 text-xs font-semibold text-[#0070D6]">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified
              </span>
            )}
          </div>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Public display name"
            className="w-full rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3 py-2.5 text-sm text-[#0d253d] focus:border-[#0087FF] focus:outline-none"
            required
          />
          <label className="flex items-center gap-2 text-sm text-[#425466]">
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
              className="w-full rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3 py-2.5 text-sm text-[#0d253d]"
            />
          )}
          <div className="flex gap-3">
            <button
              type="submit"
              className="tc-btn flex-1 rounded-xl bg-[#0087FF] py-2.5 text-sm font-semibold text-white hover:bg-[#0070D6]"
            >
              Save Profile
            </button>
            <button
              type="button"
              onClick={unlistProfile}
              className="tc-btn rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              Unlist Me
            </button>
          </div>
        </form>

        <div className="tc-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0d253d]">Personal Blocklist</h2>
          <form onSubmit={addBlock} className="flex gap-2">
            <input
              type="text"
              value={newBlockPhone}
              onChange={(e) => setNewBlockPhone(e.target.value)}
              placeholder="+1 800 555 0199"
              className="tabular-nums flex-1 rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3 py-2 text-sm text-[#0d253d] focus:border-[#0087FF] focus:outline-none"
              required
            />
            <button
              type="submit"
              className="tc-btn rounded-xl bg-[#0d253d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e3a5f]"
            >
              Block
            </button>
          </form>
          <ul className="space-y-2 text-sm text-[#0d253d]">
            {blocklist.length === 0 && (
              <li className="text-xs text-[#697386]">No numbers in your personal blocklist yet.</li>
            )}
            {blocklist.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3.5 py-2"
              >
                <span className="tabular-nums font-medium">{item.blockedE164}</span>
                <button
                  type="button"
                  onClick={() => removeBlock(item.blockedE164)}
                  aria-label={`Remove ${item.blockedE164}`}
                  className="text-xs font-medium text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="tc-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0d253d]">
            <KeyRound className="h-4 w-4 text-[#0087FF]" /> API Keys
          </h2>
          <form onSubmit={createKey} className="flex gap-2">
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name (e.g. Home Assistant)"
              className="flex-1 rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3 py-2 text-sm text-[#0d253d]"
              required
            />
            <button
              type="submit"
              className="tc-btn rounded-xl bg-[#0087FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0070D6]"
            >
              Create
            </button>
          </form>
          {createdSecret && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 font-mono text-xs text-emerald-800">
              <span className="break-all">Copy now: {createdSecret}</span>
              <button
                type="button"
                onClick={() => copyText(createdSecret, "API key")}
                className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <ul className="space-y-2 text-xs text-[#0d253d]">
            {keys.map((k) => (
              <li
                key={k.id}
                className="flex items-center justify-between rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3.5 py-2.5"
              >
                <span>
                  <strong className="font-semibold">{k.name}</strong> —{" "}
                  <span className="font-mono text-[#697386]">{k.keyPrefix}...</span>
                </span>
                <button
                  type="button"
                  onClick={() => revokeKey(k.id)}
                  className="font-semibold text-rose-600 hover:text-rose-700"
                >
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="tc-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0d253d]">
            <Webhook className="h-4 w-4 text-[#0087FF]" /> Webhooks
          </h2>
          <form onSubmit={createWebhook} className="flex gap-2">
            <input
              type="url"
              value={newHookUrl}
              onChange={(e) => setNewHookUrl(e.target.value)}
              placeholder="https://example.com/webhooks/truthcall"
              className="flex-1 rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3 py-2 text-sm text-[#0d253d]"
              required
            />
            <button
              type="submit"
              className="tc-btn rounded-xl bg-[#0087FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0070D6]"
            >
              Add
            </button>
          </form>
          {createdHookSecret && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 font-mono text-xs text-emerald-800">
              <span className="break-all">Signing secret: {createdHookSecret}</span>
              <button
                type="button"
                onClick={() => copyText(createdHookSecret, "Webhook secret")}
                className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <ul className="space-y-2 text-xs text-[#0d253d]">
            {hooks.map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] px-3.5 py-2.5"
              >
                <span className="break-all">
                  <strong className="font-medium">{h.url}</strong>{" "}
                  <span className="text-[#697386]">({h.events.join(", ")})</span>
                </span>
                <button
                  type="button"
                  onClick={() => deleteWebhook(h.id)}
                  className="shrink-0 font-semibold text-rose-600 hover:text-rose-700"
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
