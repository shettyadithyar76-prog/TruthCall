"use client";

import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Ban,
  Building2,
  EyeOff,
  Flag,
  MessageSquareWarning,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck
} from "lucide-react";
import { analyzeSmsSpam, type LookupResponse, type SmsAnalysisResult, type SpamCategory } from "@truthcall/shared";
import { apiFetch } from "@/lib/api";

const CATEGORIES: SpamCategory[] = [
  "telemarketer",
  "scam",
  "robocall",
  "phishing",
  "debt_collector",
  "harassment",
  "other"
];

function getInitials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default function LookupPage() {
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("US");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResponse | null>(null);

  const [reportCategory, setReportCategory] = useState<SpamCategory>("scam");
  const [reportComment, setReportComment] = useState("");
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestedName, setSuggestedName] = useState("");

  const [spamFeed, setSpamFeed] = useState<
    { phoneE164: string; spamScore: number; reportCount: number; topCategory: string | null }[]
  >([]);
  const [feedLoading, setFeedLoading] = useState(false);

  const [smsSender, setSmsSender] = useState("");
  const [smsText, setSmsText] = useState("");
  const [smsResult, setSmsResult] = useState<SmsAnalysisResult | null>(null);

  async function loadSpamFeed() {
    setFeedLoading(true);
    try {
      const data = await apiFetch<{
        items: { phoneE164: string; spamScore: number; reportCount: number; topCategory: string | null }[];
      }>("/v1/sync/blocklist?minScore=1&limit=6");
      setSpamFeed(data.items ?? []);
    } catch {
      setSpamFeed([]);
    } finally {
      setFeedLoading(false);
    }
  }

  useEffect(() => {
    void loadSpamFeed();
  }, []);

  async function handleAnalyzeSms(e: React.FormEvent) {
    e.preventDefault();
    let senderScore = 0;
    if (smsSender.trim()) {
      try {
        const senderLookup = await apiFetch<LookupResponse>(
          `/v1/lookup/${encodeURIComponent(smsSender.trim())}?country=${country}`
        );
        senderScore = senderLookup.spamScore;
      } catch {
        senderScore = 0;
      }
    }
    setSmsResult(analyzeSmsSpam(smsText, senderScore));
  }

  async function runLookup(targetPhone: string, targetCountry: string) {
    setError(null);
    setActionStatus(null);
    setSuggestOpen(false);
    setSuggestedName("");
    setLoading(true);
    try {
      const encoded = encodeURIComponent(targetPhone.trim());
      const data = await apiFetch<LookupResponse>(`/v1/lookup/${encoded}?country=${targetCountry}`);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    await runLookup(phone, country);
  }

  async function handleQuickTry(sample: string) {
    setPhone(sample);
    await runLookup(sample, "US");
  }

  async function handleBlockNumber() {
    if (!result) return;
    setActionStatus(null);
    try {
      await apiFetch("/v1/blocklist", {
        method: "POST",
        body: JSON.stringify({
          phone: result.e164,
          label: result.displayName ?? result.topCategory ?? "Blocked caller"
        })
      });
      setActionStatus(`Added ${result.e164} to your personal blocklist.`);
    } catch (err) {
      setActionStatus(err instanceof Error ? err.message : "Sign in to block numbers.");
    }
  }

  async function handleSuggestName(e: React.FormEvent) {
    e.preventDefault();
    if (!result || !suggestedName.trim()) return;
    setActionStatus(null);
    try {
      await apiFetch("/v1/profiles/suggest", {
        method: "POST",
        body: JSON.stringify({
          phone: result.e164,
          displayName: suggestedName.trim()
        })
      });
      setResult({ ...result, displayName: suggestedName.trim() });
      setSuggestOpen(false);
      setSuggestedName("");
      setActionStatus("Caller name suggested. Thank you for helping the community.");
    } catch (err) {
      setActionStatus(err instanceof Error ? err.message : "Sign in to suggest a caller name.");
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    setActionStatus(null);
    try {
      const updated = await apiFetch<{ spamScore: number; reportCount: number }>("/v1/reports", {
        method: "POST",
        body: JSON.stringify({
          phone: result.e164,
          category: reportCategory,
          comment: reportComment.trim() || undefined
        })
      });
      setResult({
        ...result,
        spamScore: updated.spamScore,
        reportCount: updated.reportCount,
        topCategory: reportCategory
      });
      setReportComment("");
      setActionStatus("Report submitted. Community spam score updated.");
      void loadSpamFeed();
    } catch (err) {
      setActionStatus(err instanceof Error ? err.message : "Sign in required to submit reports.");
    }
  }

  const isHighSpam = (result?.spamScore ?? 0) >= 70;
  const isCaution = (result?.spamScore ?? 0) >= 30 && !isHighSpam;

  return (
    <div className="space-y-8">
      <section className="tc-card overflow-hidden bg-gradient-to-b from-[var(--tc-hero-from)] via-[var(--tc-surface)] to-[var(--tc-surface)] p-8 sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0087FF]/12 px-3 py-1 text-xs font-semibold text-[#0087FF] dark:text-[#38bdf8]">
            <ShieldCheck className="h-3.5 w-3.5" /> Open-Source Caller ID
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--tc-ink)] sm:text-4xl">
            Know who’s calling before you pick up
          </h1>
          <p className="mt-3 text-base text-[var(--tc-ink-2)]">
            Look up any phone number for opt-in verified caller names and real-time community spam scores—with zero address-book scraping.
          </p>

          <form
            onSubmit={handleLookup}
            className="mt-7 flex flex-col gap-2.5 rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-surface)] p-2 shadow-sm sm:flex-row sm:items-center"
          >
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label="Default Country"
              className="rounded-xl bg-[var(--tc-surface-soft)] px-3 py-3 text-sm font-medium text-[var(--tc-ink)] focus:outline-none"
            >
              <option value="US">US (+1)</option>
              <option value="IN">IN (+91)</option>
              <option value="GB">GB (+44)</option>
              <option value="DE">DE (+49)</option>
              <option value="AU">AU (+61)</option>
            </select>
            <div className="flex flex-1 items-center gap-2 px-2">
              <Phone className="h-4 w-4 shrink-0 text-[var(--tc-ink-muted)]" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Search phone number (e.g. +1 415 555 2671)"
                className="tabular-nums w-full bg-transparent py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="tc-btn inline-flex items-center justify-center gap-2 rounded-xl bg-[#0087FF] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0070D6] disabled:opacity-60 transition-colors"
            >
              <Search className="h-4 w-4" />
              {loading ? "Searching..." : "Search"}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--tc-ink-muted)]">
            <span>Try:</span>
            <button
              type="button"
              onClick={() => handleQuickTry("+1 415 555 2671")}
              className="tabular-nums rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3 py-1 font-medium text-[var(--tc-ink)] hover:border-[#0087FF] hover:text-[#0087FF] transition-colors"
            >
              +1 415 555 2671
            </button>
            <button
              type="button"
              onClick={() => handleQuickTry("+1 800 555 0199")}
              className="tabular-nums rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3 py-1 font-medium text-[var(--tc-ink)] hover:border-[#e11d48] hover:text-[#e11d48] transition-colors"
            >
              +1 800 555 0199
            </button>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-950/40 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </p>
          )}
        </div>
      </section>

      {!result ? (
        <section className="grid gap-5 md:grid-cols-2">
          <div className="tc-card tc-card-interactive p-6">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0087FF]/10 text-base font-bold text-[#0087FF]">
                AD
              </div>
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-[var(--tc-ink)]">
                  Verified Caller <BadgeCheck className="h-4 w-4 text-[#0087FF]" />
                </p>
                <p className="tabular-nums text-xs text-[var(--tc-ink-muted)]">+1 415 555 2671 • US</p>
              </div>
              <span className="ml-auto rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Safe • 0/100
              </span>
            </div>
            <p className="mt-4 text-sm text-[var(--tc-ink-2)]">
              Numbers claimed via OTP show verified names and business categories, with instant unlist controls.
            </p>
          </div>

          <div className="tc-card tc-card-interactive p-6">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-[var(--tc-ink)]">Community Spam Alert</p>
                <p className="tabular-nums text-xs text-[var(--tc-ink-muted)]">+1 800 555 0199 • US</p>
              </div>
              <span className="ml-auto rounded-full bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                Scam • 84/100
              </span>
            </div>
            <p className="mt-4 text-sm text-[var(--tc-ink-2)]">
              Trust-weighted reports with 30-day time decay surface active robocalls and scams while fading stale noise.
            </p>
          </div>
        </section>
      ) : (
        <section className="grid gap-6 md:grid-cols-2">
          <div className="tc-card p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                  isHighSpam
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                    : isCaution
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                    : "bg-[#0087FF]/12 text-[#0087FF] dark:text-[#38bdf8]"
                }`}
              >
                {result.unlisted ? (
                  <EyeOff className="h-6 w-6" />
                ) : result.isBusiness ? (
                  <Building2 className="h-6 w-6" />
                ) : (
                  getInitials(result.displayName)
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="tabular-nums text-xs font-medium uppercase tracking-wider text-[var(--tc-ink-muted)]">
                  {result.country ?? "INTL"} • {result.e164}
                </p>
                <h2 className="mt-0.5 flex items-center gap-1.5 text-2xl font-bold text-[var(--tc-ink)]">
                  {result.unlisted ? (
                    "Unlisted Number"
                  ) : (
                    <>
                      <span className="truncate">{result.displayName ?? "Unknown Caller"}</span>
                      {result.isVerified && <BadgeCheck className="h-5 w-5 shrink-0 text-[#0087FF]" />}
                    </>
                  )}
                </h2>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {result.isBusiness && result.businessCategory && (
                    <span className="inline-block rounded-full bg-[#0087FF]/12 px-2.5 py-0.5 text-xs font-medium text-[#0087FF] dark:text-[#38bdf8]">
                      {result.businessCategory}
                    </span>
                  )}
                  {result.carrier && (
                    <span className="inline-block rounded-full bg-[var(--tc-surface-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--tc-ink-2)]">
                      {result.carrier}
                    </span>
                  )}
                  {result.lineType && (
                    <span className="inline-block rounded-full bg-[var(--tc-surface-soft)] px-2.5 py-0.5 text-xs font-medium capitalize text-[var(--tc-ink-2)]">
                      {result.lineType}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--tc-surface-soft)] p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[var(--tc-ink-2)]">Community Spam Score</span>
                <span
                  className={`tabular-nums font-bold ${
                    isHighSpam ? "text-rose-600 dark:text-rose-400" : isCaution ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {result.spamScore} / 100
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--tc-border)]">
                <div
                  className={`h-full rounded-full transition-all ${
                    isHighSpam ? "bg-rose-500" : isCaution ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.max(4, result.spamScore)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--tc-ink-muted)]">
                <span className="tabular-nums">{result.reportCount} community reports</span>
                {result.topCategory && (
                  <span className="rounded-md bg-[var(--tc-surface)] px-2 py-0.5 font-medium text-[var(--tc-ink)] border border-[var(--tc-border)]">
                    {result.topCategory.replace("_", " ")}
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleBlockNumber}
                className="tc-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface)] py-2.5 text-sm font-semibold text-[var(--tc-ink)] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 transition-colors"
              >
                <Ban className="h-4 w-4" /> Block
              </button>
              {!result.isVerified && !result.unlisted && (
                <button
                  type="button"
                  onClick={() => setSuggestOpen((v) => !v)}
                  className="tc-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface)] py-2.5 text-sm font-semibold text-[#0087FF] hover:border-[#0087FF] transition-colors"
                >
                  Suggest Name
                </button>
              )}
            </div>

            {suggestOpen && !result.isVerified && !result.unlisted && (
              <form onSubmit={handleSuggestName} className="flex gap-2">
                <input
                  type="text"
                  value={suggestedName}
                  onChange={(e) => setSuggestedName(e.target.value)}
                  placeholder="Enter caller or business name"
                  maxLength={80}
                  className="flex-1 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)] focus:border-[#0087FF] focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  className="tc-btn rounded-xl bg-[#0087FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0070D6]"
                >
                  Save
                </button>
              </form>
            )}
          </div>

          <form onSubmit={handleReport} className="tc-card p-6 space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-bold text-[var(--tc-ink)]">
              <Flag className="h-4 w-4 text-rose-600 dark:text-rose-400" /> Report Spam or Scam
            </h3>
            <div>
              <label className="block text-xs font-semibold text-[var(--tc-ink-2)]">Category</label>
              <select
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value as SpamCategory)}
                className="mt-1.5 w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)] focus:border-[#0087FF] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--tc-ink-2)]">Comment (optional)</label>
              <textarea
                value={reportComment}
                onChange={(e) => setReportComment(e.target.value)}
                maxLength={280}
                rows={3}
                placeholder="Briefly describe the call..."
                className="mt-1.5 w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:border-[#0087FF] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="tc-btn w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 transition-colors"
            >
              Submit Spam Report
            </button>
            {actionStatus && (
              <p className="rounded-lg bg-[#0087FF]/12 px-3 py-2 text-xs font-medium text-[#0087FF] dark:text-[#38bdf8]">
                {actionStatus}
              </p>
            )}
          </form>
        </section>
      )}

      <section className="grid gap-6 md:grid-cols-2">
        <div className="tc-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--tc-ink)]">
              <ShieldAlert className="h-4.5 w-4.5 text-rose-600 dark:text-rose-400" /> Live Community Spam Feed
            </h2>
            <button
              type="button"
              onClick={loadSpamFeed}
              disabled={feedLoading}
              aria-label="Refresh spam feed"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-2.5 py-1 text-xs font-medium text-[var(--tc-ink-2)] hover:text-[var(--tc-ink)]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${feedLoading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
          <ul className="space-y-2">
            {spamFeed.length === 0 && (
              <li className="text-xs text-[var(--tc-ink-muted)]">No spam reports recorded yet.</li>
            )}
            {spamFeed.map((item) => (
              <li key={item.phoneE164}>
                <button
                  type="button"
                  onClick={() => handleQuickTry(item.phoneE164)}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3.5 py-2.5 text-left hover:border-[#0087FF] transition-colors"
                >
                  <div>
                    <p className="tabular-nums text-sm font-semibold text-[var(--tc-ink)]">{item.phoneE164}</p>
                    <p className="text-xs text-[var(--tc-ink-muted)]">
                      {item.topCategory ? item.topCategory.replace("_", " ") : "reported"} • {item.reportCount ?? 1} reports
                    </p>
                  </div>
                  <span
                    className={`tabular-nums rounded-full px-2.5 py-1 text-xs font-semibold ${
                      item.spamScore >= 70
                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {item.spamScore}/100
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleAnalyzeSms} className="tc-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--tc-ink)]">
            <MessageSquareWarning className="h-4.5 w-4.5 text-[#0087FF]" /> SMS Spam Checker
          </h2>
          <input
            type="text"
            value={smsSender}
            onChange={(e) => setSmsSender(e.target.value)}
            placeholder="Sender number (optional, e.g. +1 800 555 0199)"
            className="tabular-nums w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:border-[#0087FF] focus:outline-none"
          />
          <textarea
            value={smsText}
            onChange={(e) => setSmsText(e.target.value)}
            rows={3}
            placeholder="Paste SMS text to scan for phishing links, KYC scams, or OTP lures..."
            className="w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:border-[#0087FF] focus:outline-none"
            required
          />
          <button
            type="submit"
            className="tc-btn w-full rounded-xl bg-[#0087FF] py-2.5 text-sm font-semibold text-white hover:bg-[#0070D6] transition-colors"
          >
            Analyze SMS
          </button>
          {smsResult && (
            <div className="rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold capitalize text-[var(--tc-ink)]">
                  Verdict: {smsResult.verdict}
                </span>
                <span
                  className={`tabular-nums font-bold ${
                    smsResult.verdict === "spam"
                      ? "text-rose-600 dark:text-rose-400"
                      : smsResult.verdict === "suspicious"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  Risk {smsResult.riskScore}/100
                </span>
              </div>
              {smsResult.matchedSignals.length > 0 && (
                <p className="text-xs text-[var(--tc-ink-2)]">
                  Signals: {smsResult.matchedSignals.join(" • ")}
                </p>
              )}
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
