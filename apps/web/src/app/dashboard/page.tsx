"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  const [status, setStatus] = useState<string | null>(null);

  const [blocklist, setBlocklist] = useState<BlocklistItem[]>([]);
  const [newBlockPhone, setNewBlockPhone] = useState("");

  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);

  const [hooks, setHooks] = useState<WebhookItem[]>([]);
  const [newHookUrl, setNewHookUrl] = useState("");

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
        profile: { displayName: string | null; isBusiness: boolean; businessCategory: string | null } | null;
      }>("/v1/profiles/me");
      setPhoneE164(me.phoneE164);
      setDisplayName(me.profile?.displayName ?? "");
      setIsBusiness(me.profile?.isBusiness ?? false);
      setBusinessCategory(me.profile?.businessCategory ?? "");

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
    setStatus("Caller ID profile updated.");
  }

  async function unlistProfile() {
    await apiFetch("/v1/profiles/unlist", { method: "POST" });
    setDisplayName("");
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

  async function createWebhook(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/v1/webhooks", {
      method: "POST",
      body: JSON.stringify({
        url: newHookUrl,
        events: ["spam.threshold_reached", "report.created"]
      })
    });
    setNewHookUrl("");
    await loadDashboard();
  }

  if (!hasToken) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center">
        <h1 className="text-xl font-semibold text-white">Sign in required</h1>
        <p className="mt-2 text-sm text-slate-400">
          Authenticate with your phone number to manage your Caller ID profile, blocklist, and API keys.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">TruthCall Dashboard</h1>
          <p className="text-sm text-slate-400">Signed in as {phoneE164}</p>
        </div>
        <button
          onClick={() => {
            setStoredToken(null);
            setHasToken(false);
          }}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
        >
          Sign Out
        </button>
      </div>

      {status && (
        <div className="rounded-xl border border-sky-500/30 bg-sky-950/40 px-4 py-2.5 text-sm text-sky-200">
          {status}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={saveProfile} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Opt-In Caller ID Profile</h2>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Public display name"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            required
          />
          <label className="flex items-center gap-2 text-sm text-slate-300">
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
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />
          )}
          <div className="flex gap-3">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              Save Profile
            </button>
            <button
              type="button"
              onClick={unlistProfile}
              className="rounded-xl border border-rose-500/40 px-4 py-2.5 text-sm text-rose-300 hover:bg-rose-950/40"
            >
              Unlist Me
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Personal Blocklist</h2>
          <form onSubmit={addBlock} className="flex gap-2">
            <input
              type="text"
              value={newBlockPhone}
              onChange={(e) => setNewBlockPhone(e.target.value)}
              placeholder="+1 800 555 0199"
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              required
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            >
              Block
            </button>
          </form>
          <ul className="space-y-2 text-sm text-slate-300">
            {blocklist.map((item) => (
              <li key={item.id} className="flex items-center justify-between rounded-lg bg-slate-950 px-3 py-2">
                <span>{item.blockedE164}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">API Keys</h2>
          <form onSubmit={createKey} className="flex gap-2">
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name (e.g. Home Assistant)"
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              required
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950"
            >
              Create
            </button>
          </form>
          {createdSecret && (
            <p className="rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300 break-all">
              Secret (copy now): {createdSecret}
            </p>
          )}
          <ul className="space-y-2 text-xs text-slate-300">
            {keys.map((k) => (
              <li key={k.id} className="rounded-lg bg-slate-950 px-3 py-2">
                {k.name} — <span className="font-mono text-slate-400">{k.keyPrefix}...</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Webhooks</h2>
          <form onSubmit={createWebhook} className="flex gap-2">
            <input
              type="url"
              value={newHookUrl}
              onChange={(e) => setNewHookUrl(e.target.value)}
              placeholder="https://example.com/webhooks/truthcall"
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              required
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950"
            >
              Add
            </button>
          </form>
          <ul className="space-y-2 text-xs text-slate-300">
            {hooks.map((h) => (
              <li key={h.id} className="rounded-lg bg-slate-950 px-3 py-2 break-all">
                {h.url} ({h.events.join(", ")})
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
