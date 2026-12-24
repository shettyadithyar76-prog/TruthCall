"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Ban, Building2, Flag, RefreshCw, Search, Tag } from "lucide-react";
import type { SpamCategory } from "@truthcall/shared";
import { apiFetch, getStoredToken } from "@/lib/api";
import { CopyButton } from "@/components/CopyButton";

interface CommunityFeedItem {
  id: string;
  kind: "named" | "spam";
  phoneE164: string;
  displayName: string | null;
  isBusiness: boolean;
  businessCategory: string | null;
  isVerified: boolean;
  category: string | null;
  comment: string | null;
  spamScore: number | null;
  reportCount: number | null;
  createdAt: string;
}

const CATEGORIES: SpamCategory[] = [
  "scam",
  "telemarketer",
  "robocall",
  "phishing",
  "debt_collector",
  "harassment",
  "other"
];

export default function CommunityPage() {
  const [signedIn, setSignedIn] = useState(false);
  const [mode, setMode] = useState<"name" | "spam">("name");
  const [country, setCountry] = useState("US");
  const [phone, setPhone] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isBusiness, setIsBusiness] = useState(false);
  const [businessCategory, setBusinessCategory] = useState("");
  const [category, setCategory] = useState<SpamCategory>("scam");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [filter, setFilter] = useState<"all" | "named" | "spam">("all");
  const [search, setSearch] = useState("");
  const [pageLimit, setPageLimit] = useState(15);
  const [items, setItems] = useState<CommunityFeedItem[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);

  async function loadFeed(activeFilter = filter, q = search, limit = pageLimit) {
    setLoadingFeed(true);
    try {
      const params = new URLSearchParams({ filter: activeFilter, limit: String(limit) });
      if (q.trim()) params.set("q", q.trim());
      const data = await apiFetch<{ items: CommunityFeedItem[] }>(
        `/v1/community/feed?${params.toString()}`
      );
      setItems(data.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoadingFeed(false);
    }
  }

  useEffect(() => {
    setSignedIn(Boolean(getStoredToken()));
    const onAuth = () => setSignedIn(Boolean(getStoredToken()));
    window.addEventListener("truthcall-auth-changed", onAuth);
    return () => window.removeEventListener("truthcall-auth-changed", onAuth);
  }, []);

  // Debounce search input by 300ms so typing doesn't spam the API
  useEffect(() => {
    const timer = setTimeout(() => {
      void loadFeed(filter, search, pageLimit);
    }, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [filter, search, pageLimit]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    setSubmitting(true);
    try {
      if (mode === "name") {
        await apiFetch("/v1/profiles/suggest", {
          method: "POST",
          body: JSON.stringify({
            phone: phone.trim(),
            defaultCountry: country,
            displayName: displayName.trim(),
            isBusiness,
            businessCategory: isBusiness ? businessCategory.trim() || undefined : undefined
          })
        });
        setDisplayName("");
        setBusinessCategory("");
        setStatus("Caller name saved to the community directory.");
      } else {
        await apiFetch("/v1/reports", {
          method: "POST",
          body: JSON.stringify({
            phone: phone.trim(),
            defaultCountry: country,
            category,
            comment: comment.trim() || undefined
          })
        });
        setComment("");
        setStatus("Spam report submitted to the community feed.");
      }
      void loadFeed(filter, search);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBlock(item: CommunityFeedItem) {
    setError(null);
    setStatus(null);
    try {
      await apiFetch("/v1/blocklist", {
        method: "POST",
        body: JSON.stringify({
          phone: item.phoneE164,
          label: item.displayName ?? item.category ?? "Community flagged"
        })
      });
      setStatus(`Added ${item.phoneE164} to your personal blocklist.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in to block numbers.");
    }
  }

  return (
    <div className="space-y-10 pb-12 pt-4">
      <section className="space-y-2">
        <p className="font-display text-xs uppercase tracking-wider text-[var(--tc-accent)]">
          Community Directory
        </p>
        <h1 className="font-display text-4xl font-medium tracking-tight text-[var(--tc-ink)]">
          Name unknown callers &amp; report spam
        </h1>
        <p className="max-w-2xl text-base text-[var(--tc-ink-2)]">
          Anyone can browse community-tagged numbers and live scam reports. Sign in to contribute caller names or flag spam callers.
        </p>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Sticky Tabbed Contribute Card */}
        <section className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
          <div className="tc-card p-6 space-y-5">
            <div className="grid grid-cols-2 gap-2 font-display">
              <button
                type="button"
                onClick={() => {
                  setMode("name");
                  setError(null);
                  setStatus(null);
                }}
                className={`tc-sharp inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                  mode === "name"
                    ? "border-[#0e7a5f] bg-[#0e7a5f] text-[#fcfcfd] dark:border-[#faf8f9] dark:bg-[#16161a]"
                    : "border-[var(--tc-border)] bg-[var(--tc-surface-soft)] text-[var(--tc-ink-2)]"
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                Name a Number
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("spam");
                  setError(null);
                  setStatus(null);
                }}
                className={`tc-sharp inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                  mode === "spam"
                    ? "border-[#c8303a] bg-[#c8303a] text-white"
                    : "border-[var(--tc-border)] bg-[var(--tc-surface-soft)] text-[var(--tc-ink-2)]"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                Report Spam
              </button>
            </div>

            {!signedIn && (
              <div className="tc-sharp flex items-center justify-between gap-3 rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-3 text-xs font-display">
                <span className="text-[var(--tc-ink-2)]">Sign in required to submit entries.</span>
                <Link
                  href="/login"
                  className="tc-sharp rounded-full bg-[#0e7a5f] dark:bg-[#16161a] dark:border dark:border-[#222325] px-3 py-1 font-medium text-[#fcfcfd] hover:opacity-90"
                >
                  Sign In →
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3 font-display">
              <div className="flex gap-2">
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  aria-label="Country"
                  className="tc-sharp rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)] focus:outline-none"
                >
                  <option value="US">US (+1)</option>
                  <option value="IN">IN (+91)</option>
                  <option value="GB">GB (+44)</option>
                  <option value="DE">DE (+49)</option>
                  <option value="AU">AU (+61)</option>
                </select>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 415 858 6273"
                  className="tc-sharp tabular-nums flex-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:outline-none"
                  required
                />
              </div>

              {mode === "name" ? (
                <>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Caller or business name"
                    className="tc-sharp w-full rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:outline-none"
                    required
                  />
                  <label className="flex items-center gap-2 text-xs text-[var(--tc-ink-2)]">
                    <input
                      type="checkbox"
                      checked={isBusiness}
                      onChange={(e) => setIsBusiness(e.target.checked)}
                    />
                    This is a business number
                  </label>
                  {isBusiness && (
                    <input
                      type="text"
                      value={businessCategory}
                      onChange={(e) => setBusinessCategory(e.target.value)}
                      placeholder="Business category (e.g. Delivery, Clinic)"
                      className="tc-sharp w-full rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:outline-none"
                    />
                  )}
                </>
              ) : (
                <>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SpamCategory)}
                    aria-label="Spam category"
                    className="tc-sharp w-full rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-2 text-sm text-[var(--tc-ink)] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Optional note (e.g. Pretended to be bank support)"
                    className="tc-sharp w-full rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:outline-none"
                  />
                </>
              )}

              <button
                type="submit"
                disabled={submitting || !signedIn}
                className={`tc-btn tc-sharp w-full rounded-full px-5 py-2.5 text-sm font-medium text-[#fcfcfd] transition-opacity disabled:opacity-45 ${
                  mode === "spam"
                    ? "bg-[#c8303a]"
                    : "bg-[#0e7a5f] dark:border dark:border-[#222325] dark:bg-[#16161a]"
                }`}
              >
                {submitting
                  ? "Submitting…"
                  : mode === "name"
                  ? "Submit Caller Name"
                  : "Submit Spam Report"}
              </button>
            </form>

            {error && (
              <p className="text-xs text-[#c8303a]">{error}</p>
            )}
            {status && (
              <p className="text-xs text-[#0e7a5f] dark:text-[#22c55e]">{status}</p>
            )}
          </div>
        </section>

        {/* Right: Filterable Community Feed */}
        <section className="lg:col-span-7 space-y-4">
          <div className="tc-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 font-display">
              <div className="tc-sharp relative inline-flex rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-1">
                <span
                  aria-hidden="true"
                  className="tc-pill-glide tc-sharp pointer-events-none absolute inset-y-1 left-1 w-[calc(33.333%-3px)] rounded-full bg-[#0e7a5f] dark:bg-[#c8303a]"
                  style={{
                    transform:
                      filter === "all"
                        ? "translateX(0%)"
                        : filter === "named"
                        ? "translateX(100%)"
                        : "translateX(200%)"
                  }}
                />
                {(["all", "named", "spam"] as const).map((f) => {
                  const active = filter === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        setFilter(f);
                        void loadFeed(f, search);
                      }}
                      className={`tc-sharp relative z-10 min-w-[96px] rounded-full px-3 py-1 text-center text-xs font-medium transition-colors duration-200 ${
                        active ? "text-[#fcfcfd]" : "text-[var(--tc-ink-2)] hover:text-[var(--tc-ink)]"
                      }`}
                    >
                      {f === "all" ? "All" : f === "named" ? "Named" : "Spam"}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => void loadFeed(filter, search)}
                className="tc-sharp inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-1.5 text-xs font-medium text-[var(--tc-ink)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingFeed ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            <div className="tc-sharp group flex items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 font-display transition-all duration-300 focus-within:border-[#0e7a5f] focus-within:shadow-sm dark:focus-within:border-[#faf8f9]">
              <Search className="h-4 w-4 text-[var(--tc-ink-muted)] transition-transform duration-300 group-focus-within:-rotate-12 group-focus-within:scale-110" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPageLimit(15);
                }}
                placeholder="Search by phone, caller name, or spam category…"
                className="w-full bg-transparent py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:outline-none"
              />
            </div>
          </div>

          {loadingFeed ? (
            <div className="space-y-3">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="tc-card p-5 space-y-2.5">
                  <div className="tc-skeleton h-4 w-40 rounded-full" />
                  <div className="tc-skeleton h-3 w-64 rounded-full" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="tc-card tc-reveal p-6 space-y-3 text-sm text-[var(--tc-ink-muted)]">
              <p>
                {search || filter !== "all"
                  ? "No entries match your current filter."
                  : "No community entries yet. Tag a caller or report a scammer on the left to populate the directory."}
              </p>
              {(search || filter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                    setPageLimit(15);
                  }}
                  className="tc-btn rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-1.5 text-xs font-medium text-[var(--tc-ink)] hover:border-[var(--tc-accent)]"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="tc-reveal space-y-3">
              {items.map((item) => {
                const isSpam = item.kind === "spam";
                return (
                  <div key={item.id} className="tc-card p-5 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 font-display">
                        <span className="tabular-nums text-sm font-medium text-[var(--tc-ink)]">
                          {item.phoneE164}
                        </span>
                        <CopyButton value={item.phoneE164} label="phone number" />
                        <span
                          className={`tc-sharp rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isSpam
                              ? "bg-[#c8303a] text-white"
                              : "bg-[#0e7a5f] text-[#fcfcfd] dark:bg-[#16161a] dark:border dark:border-[#222325]"
                          }`}
                        >
                          {isSpam
                            ? `${item.category ?? "spam"} · ${item.spamScore ?? 0}/100`
                            : item.isVerified
                            ? "Verified"
                            : "Community Named"}
                        </span>
                      </div>

                      <p className="font-display flex items-center gap-1.5 text-base font-medium text-[var(--tc-ink)]">
                        {isSpam
                          ? item.comment || `${item.reportCount ?? 1} community reports`
                          : item.displayName}
                        {!isSpam && item.isVerified && (
                          <BadgeCheck className="h-4 w-4 text-[#0e7a5f]" />
                        )}
                      </p>

                      {!isSpam && item.isBusiness && (
                        <p className="inline-flex items-center gap-1 text-xs text-[var(--tc-ink-muted)]">
                          <Building2 className="h-3.5 w-3.5" />
                          Business{item.businessCategory ? ` · ${item.businessCategory}` : ""}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleBlock(item)}
                      className="tc-sharp font-display inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-1.5 text-xs font-medium text-[var(--tc-ink)] hover:border-[#c8303a]"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Block
                    </button>
                  </div>
                );
              })}
              {items.length >= pageLimit && pageLimit < 100 && (
                <button
                  type="button"
                  onClick={() => setPageLimit((prev) => prev + 15)}
                  className="tc-btn w-full rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] py-2.5 text-xs font-medium text-[var(--tc-ink)] hover:border-[var(--tc-accent)]"
                >
                  Load more entries
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
