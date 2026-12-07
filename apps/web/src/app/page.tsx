"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  Terminal
} from "lucide-react";
import {
  analyzeSmsSpam,
  type LookupResponse,
  type SmsAnalysisResult,
  type SpamCategory
} from "@truthcall/shared";
import { apiFetch } from "@/lib/api";
import { HomeLight } from "@/components/HomeLight";

const CATEGORIES: SpamCategory[] = [
  "telemarketer",
  "scam",
  "robocall",
  "phishing",
  "debt_collector",
  "harassment",
  "other"
];

const TESTIMONIALS = [
  {
    quote:
      "We replaced proprietary caller-ID apps across our engineering team with self-hosted TruthCall. Zero address-book uploads, fast Postgres lookups, and full control over our blocklist.",
    name: "Aarav Mehta",
    role: "Infrastructure Lead, Pune",
    initials: "AM"
  },
  {
    quote:
      "Having an open-source CallScreeningService on Android that syncs community spam scores offline means robocalls never even ring.",
    name: "Elena Rostova",
    role: "Mobile Security Researcher",
    initials: "ER"
  },
  {
    quote:
      "The time-decay scoring prevents recycled phone numbers from staying blacklisted forever, while active scam campaigns hit high risk within minutes.",
    name: "Marcus Vance",
    role: "VoIP Systems Architect",
    initials: "MV"
  }
];

const FAQS = [
  {
    q: "Does TruthCall upload or scrape my contacts?",
    a: "Never. Unlike proprietary caller-ID apps, TruthCall never reads or uploads your phonebook. Caller names come strictly from opt-in OTP-verified profiles, community Suggest Name tags, and optional carrier lookups."
  },
  {
    q: "Why do some personal numbers show Unknown Caller?",
    a: "Because we do not scrape private contact lists. Numbers appear with names when their owner claims an opt-in profile on /dashboard or when a signed-in user tags it via Suggest Name."
  },
  {
    q: "How is the 0–100 spam score calculated?",
    a: "Each report is weighted by reporter trust and decays exponentially with a 30-day half-life, so active scam campaigns score high while stale reports fade naturally."
  },
  {
    q: "How does authentication work without paid SMS?",
    a: "You can sign in using Email OTP (via Resend or self-hosted FreeResend) or Phone SMS OTP (console mode in dev, Twilio in production)."
  },
  {
    q: "Can I self-host TruthCall on my own server?",
    a: "Yes. TruthCall is licensed under AGPL-3.0 and ships with Dockerfiles, docker-compose.yml, and Drizzle migrations for any PostgreSQL database."
  },
  {
    q: "Can I connect TruthCall to Home Assistant or bots?",
    a: "Yes. Create an X-API-Key token and register HMAC-SHA256 signed webhooks on /dashboard to receive alerts on new reports or high-spam thresholds."
  }
];

function getInitials(name: string | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default function HomePage() {
  const [phone, setPhone] = useState("+1 415 858 6273");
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

  async function handleQuickTry(sample: string, c: string) {
    setCountry(c);
    setPhone(sample);
    await runLookup(sample, c);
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

  const isHighSpam = (result?.spamScore ?? 0) >= 70;
  const isCaution = (result?.spamScore ?? 0) >= 30 && !isHighSpam;

  return (
    <>
      <HomeLight
        phone={phone}
        setPhone={setPhone}
        country={country}
        setCountry={setCountry}
        loading={loading}
        error={error}
        result={result}
        reportCategory={reportCategory}
        setReportCategory={setReportCategory}
        reportComment={reportComment}
        setReportComment={setReportComment}
        actionStatus={actionStatus}
        suggestOpen={suggestOpen}
        setSuggestOpen={setSuggestOpen}
        suggestedName={suggestedName}
        setSuggestedName={setSuggestedName}
        spamFeed={spamFeed}
        feedLoading={feedLoading}
        smsSender={smsSender}
        setSmsSender={setSmsSender}
        smsText={smsText}
        setSmsText={setSmsText}
        smsResult={smsResult}
        handleLookup={handleLookup}
        handleQuickTry={handleQuickTry}
        handleBlockNumber={handleBlockNumber}
        handleSuggestName={handleSuggestName}
        handleReport={handleReport}
        loadSpamFeed={loadSpamFeed}
        handleAnalyzeSms={handleAnalyzeSms}
        categories={CATEGORIES}
        testimonials={TESTIMONIALS}
        faqs={FAQS}
      />
      <div className="hidden dark:block space-y-24 pb-12">
      {/* 3. Hero */}
      <section
        id="lookup"
        className="relative grid items-center gap-12 pt-10 pb-8 lg:grid-cols-12 lg:pt-20 lg:pb-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 -z-10 h-[680px] w-[860px] opacity-0 dark:opacity-100"
          style={{
            background:
              "radial-gradient(ellipse 64% 60% at 58% 48%, rgba(200, 48, 58, 0.36) 0%, rgba(124, 24, 32, 0.18) 42%, transparent 72%)"
          }}
        />
        <div className="space-y-7 lg:col-span-6">
          <h1 className="text-[48px] leading-[1.04] font-medium tracking-tight text-[var(--tc-ink)] sm:text-[56px] lg:text-[74px]">
            Know who is calling before you pick up.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-[var(--tc-ink-2)]">
            Opt-in verified caller ID and real-time community spam protection. Built open-source with zero contact-book scraping.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href="#lookup-input"
              className="tc-btn tc-sharp inline-flex items-center justify-center border border-[var(--tc-border)] bg-[#0087FF] dark:bg-[#16161a] px-6 py-3 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            >
              Search a number
            </a>
            <Link
              href="/dashboard"
              className="tc-btn tc-sharp inline-flex items-center justify-center border border-[var(--tc-border)] bg-[var(--tc-surface)] px-6 py-3 text-sm font-medium text-[var(--tc-ink)] hover:border-[var(--tc-ink-muted)] transition-colors"
            >
              Open Dashboard
            </Link>
          </div>

          <div className="pt-4 space-y-4">
            <p className="text-xs uppercase tracking-wider text-[var(--tc-ink-muted)]">
              Open-source caller intelligence, zero data harvesting
            </p>
            <div className="grid grid-cols-3 gap-6 border-t border-[var(--tc-border)] pt-5">
              <div>
                <p className="tabular-nums text-2xl font-medium text-[var(--tc-ink)]">0</p>
                <p className="text-xs text-[var(--tc-ink-muted)]">contacts scraped</p>
              </div>
              <div>
                <p className="tabular-nums text-2xl font-medium text-[var(--tc-ink)]">30d</p>
                <p className="text-xs text-[var(--tc-ink-muted)]">spam decay</p>
              </div>
              <div>
                <p className="tabular-nums text-2xl font-medium text-[var(--tc-ink)]">100%</p>
                <p className="text-xs text-[var(--tc-ink-muted)]">AGPL-3.0</p>
              </div>
            </div>
          </div>
        </div>

        {/* Browser-Framed Interactive Product UI over #c8303a glow */}
        <div className="relative lg:col-span-6">

          <div className="tc-card relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-2.5 text-xs text-[var(--tc-ink-muted)]">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--tc-border)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--tc-border)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--tc-border)]" />
              </div>
              <span className="tabular-nums">truthcall.vercel.app/lookup</span>
              <span className="w-8" />
            </div>

            <div className="p-6 space-y-5">
              <form onSubmit={handleLookup} className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  aria-label="Country"
                  className="tc-sharp border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)] focus:outline-none"
                >
                  <option value="US">US (+1)</option>
                  <option value="IN">IN (+91)</option>
                  <option value="GB">GB (+44)</option>
                  <option value="DE">DE (+49)</option>
                  <option value="AU">AU (+61)</option>
                </select>
                <div className="tc-sharp flex flex-1 items-center gap-2 border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--tc-ink-muted)]" />
                  <input
                    id="lookup-input"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 415 858 6273"
                    className="tabular-nums w-full bg-transparent py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)] focus:outline-none"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="tc-btn tc-sharp inline-flex items-center justify-center gap-2 border border-[var(--tc-border)] bg-[#0087FF] dark:bg-[#16161a] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
                >
                  <Search className="h-4 w-4" />
                  {loading ? "..." : "Search"}
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--tc-ink-muted)]">
                <span>Try:</span>
                <button
                  type="button"
                  onClick={() => handleQuickTry("+1 415 858 6273", "US")}
                  className="tc-sharp tabular-nums border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-2.5 py-1 text-[var(--tc-ink-2)] hover:text-[var(--tc-ink)]"
                >
                  +1 415 858 6273
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickTry("+1 800 555 0199", "US")}
                  className="tc-sharp tabular-nums border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-2.5 py-1 text-[var(--tc-ink-2)] hover:text-[var(--tc-ink)]"
                >
                  +1 800 555 0199
                </button>
              </div>

              {error && (
                <p className="border border-[#c8303a] bg-[#c8303a]/10 px-3 py-2 text-xs text-[var(--tc-ink)]">
                  {error}
                </p>
              )}

              {result ? (
                <div className="space-y-4 border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="tc-sharp flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--tc-border)] bg-[var(--tc-surface)] text-sm font-medium text-[var(--tc-ink)]">
                        {result.unlisted ? (
                          <EyeOff className="h-5 w-5" />
                        ) : result.isBusiness ? (
                          <Building2 className="h-5 w-5" />
                        ) : (
                          getInitials(result.displayName)
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="tabular-nums text-xs text-[var(--tc-ink-muted)]">
                          {result.country ?? "INTL"} · {result.e164}
                        </p>
                        <h2 className="flex items-center gap-1.5 truncate text-xl font-medium text-[var(--tc-ink)]">
                          {result.unlisted
                            ? "Unlisted Number"
                            : result.displayName ?? "Unknown Caller"}
                          {result.isVerified && <BadgeCheck className="h-4 w-4 text-[#0087FF]" />}
                        </h2>
                      </div>
                    </div>
                    <span
                      className={`tabular-nums px-2.5 py-1 text-xs font-medium ${
                        isHighSpam
                          ? "bg-[#c8303a] text-white"
                          : isCaution
                          ? "bg-amber-600 text-white"
                          : "bg-emerald-600/20 text-emerald-400"
                      }`}
                    >
                      {result.spamScore}/100
                    </span>
                  </div>

                  {(result.carrier || result.lineType || result.businessCategory) && (
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {result.businessCategory && (
                        <span className="border border-[var(--tc-border)] bg-[var(--tc-surface)] px-2.5 py-0.5 text-[var(--tc-ink-2)]">
                          {result.businessCategory}
                        </span>
                      )}
                      {result.carrier && (
                        <span className="border border-[var(--tc-border)] bg-[var(--tc-surface)] px-2.5 py-0.5 text-[var(--tc-ink-2)]">
                          {result.carrier}
                        </span>
                      )}
                      {result.lineType && (
                        <span className="border border-[var(--tc-border)] bg-[var(--tc-surface)] px-2.5 py-0.5 capitalize text-[var(--tc-ink-2)]">
                          {result.lineType}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full bg-[var(--tc-border)]">
                      <div
                        className={`h-full ${
                          isHighSpam ? "bg-[#c8303a]" : isCaution ? "bg-amber-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.max(4, result.spamScore)}%` }}
                      />
                    </div>
                    <p className="tabular-nums text-xs text-[var(--tc-ink-muted)]">
                      {result.reportCount} community reports
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleBlockNumber}
                      className="tc-btn tc-sharp inline-flex flex-1 items-center justify-center gap-1.5 border border-[var(--tc-border)] bg-[var(--tc-surface)] py-2 text-xs font-medium text-[var(--tc-ink)] hover:border-[#c8303a]"
                    >
                      <Ban className="h-3.5 w-3.5" /> Block
                    </button>
                    {!result.isVerified && !result.unlisted && (
                      <button
                        type="button"
                        onClick={() => setSuggestOpen((v) => !v)}
                        className="tc-btn tc-sharp flex-1 border border-[var(--tc-border)] bg-[var(--tc-surface)] py-2 text-xs font-medium text-[var(--tc-ink)] hover:border-[var(--tc-ink-muted)]"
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
                        placeholder="Caller or business name"
                        maxLength={80}
                        className="tc-sharp flex-1 border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3 py-1.5 text-xs text-[var(--tc-ink)] focus:outline-none"
                        required
                      />
                      <button
                        type="submit"
                        className="tc-sharp border border-[var(--tc-border)] bg-[#16161a] px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Save
                      </button>
                    </form>
                  )}

                  {actionStatus && (
                    <p className="text-xs text-[var(--tc-ink-2)]">{actionStatus}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3 border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-5">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-base font-medium text-[var(--tc-ink)]">
                      +1 415 858 6273
                    </span>
                    <span className="bg-emerald-600/20 px-2 py-0.5 text-xs font-medium text-emerald-400">
                      Safe · 0/100
                    </span>
                  </div>
                  <p className="text-xs text-[var(--tc-ink-muted)]">
                    Carrier: AT&amp;T Mobility LLC · Type: Mobile
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Floating Scam Alert Card */}
          <div className="tc-card mt-4 flex items-center justify-between gap-4 px-4 py-3 sm:absolute sm:-bottom-5 sm:-left-6 sm:mt-0 sm:w-80">
            <span className="tabular-nums text-sm font-medium text-[var(--tc-ink)]">
              +1 800 555 0199
            </span>
            <span className="inline-flex items-center gap-1.5 bg-[#c8303a] px-2.5 py-1 text-xs font-medium text-white tabular-nums">
              <ShieldAlert className="h-3.5 w-3.5" /> 84/100 Scam
            </span>
          </div>
        </div>
      </section>

      {/* 4. Features (3 alternating rows) */}
      <section id="features" className="space-y-24 pt-10">
        {/* Row 1: Report Spam */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-xs uppercase tracking-wider text-[var(--tc-ink-muted)]">
              01 · Caller Intelligence
            </p>
            <h2 className="text-3xl font-medium text-[var(--tc-ink)]">
              Opt-in identity and community spam reporting
            </h2>
            <p className="text-base leading-relaxed text-[var(--tc-ink-2)]">
              Claim your own number via Email or SMS OTP, unlist anytime, or flag robocalls and phishing attempts in seconds.
            </p>
          </div>
          <div className="tc-card p-6 lg:col-span-7">
            <form onSubmit={handleReport} className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium text-[var(--tc-ink)]">
                  <Flag className="h-4 w-4 text-[#c8303a]" /> Report Spam Number
                </span>
                <span className="tabular-nums text-xs text-[var(--tc-ink-muted)]">
                  Target: {result?.e164 ?? phone}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value as SpamCategory)}
                  className="tc-sharp border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.replace("_", " ")}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  maxLength={280}
                  placeholder="Optional note (e.g. fake KYC call)"
                  className="tc-sharp border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2.5 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)]"
                />
              </div>
              <button
                type="submit"
                className="tc-btn tc-sharp border border-[var(--tc-border)] bg-[#0087FF] dark:bg-[#16161a] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
              >
                Submit Spam Report
              </button>
            </form>
          </div>
        </div>

        {/* Row 2: Live Community Spam Feed (swapped sides) */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="tc-card p-6 space-y-4 lg:order-1 lg:col-span-7">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--tc-ink)]">
                Live Community Spam Feed
              </span>
              <button
                type="button"
                onClick={loadSpamFeed}
                disabled={feedLoading}
                className="tc-sharp inline-flex items-center gap-1.5 border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-1 text-xs text-[var(--tc-ink-2)] hover:text-[var(--tc-ink)]"
              >
                <RefreshCw className={`h-3 w-3 ${feedLoading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
            <div className="space-y-2">
              {spamFeed.length === 0 ? (
                <p className="text-xs text-[var(--tc-ink-muted)]">
                  No active spam reports yet — submit one above to populate the feed.
                </p>
              ) : (
                spamFeed.map((item) => (
                  <button
                    key={item.phoneE164}
                    type="button"
                    onClick={() => handleQuickTry(item.phoneE164, "US")}
                    className="flex w-full items-center justify-between border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3.5 py-2.5 text-left hover:border-[var(--tc-ink-muted)]"
                  >
                    <div>
                      <p className="tabular-nums text-sm font-medium text-[var(--tc-ink)]">
                        {item.phoneE164}
                      </p>
                      <p className="text-xs text-[var(--tc-ink-muted)]">
                        {item.topCategory?.replace("_", " ") ?? "spam"} · {item.reportCount ?? 1} reports
                      </p>
                    </div>
                    <span className="tabular-nums bg-[#c8303a] px-2.5 py-0.5 text-xs font-medium text-white">
                      {item.spamScore}/100
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4 lg:order-2 lg:col-span-5">
            <p className="text-xs uppercase tracking-wider text-[var(--tc-ink-muted)]">
              02 · Time-Decay Scoring
            </p>
            <h2 className="text-3xl font-medium text-[var(--tc-ink)]">
              Reputation that stays accurate over time
            </h2>
            <p className="text-base leading-relaxed text-[var(--tc-ink-2)]">
              Reports decay exponentially over a 30-day half-life so recycled numbers recover while active scam waves stay blocked.
            </p>
          </div>
        </div>

        {/* Row 3: SMS Spam Checker */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-xs uppercase tracking-wider text-[var(--tc-ink-muted)]">
              03 · SMS Protection
            </p>
            <h2 className="text-3xl font-medium text-[var(--tc-ink)]">
              Scan suspicious SMS messages locally
            </h2>
            <p className="text-base leading-relaxed text-[var(--tc-ink-2)]">
              Detect shortened phishing links, fake KYC suspension lures, and OTP scams right in your browser or offline on mobile.
            </p>
          </div>

          <div className="tc-card p-6 lg:col-span-7">
            <form onSubmit={handleAnalyzeSms} className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--tc-ink)]">
                <MessageSquareWarning className="h-4 w-4 text-[#c8303a]" /> SMS Spam Checker
              </div>
              <input
                type="text"
                value={smsSender}
                onChange={(e) => setSmsSender(e.target.value)}
                placeholder="Sender number (optional, e.g. +1 800 555 0199)"
                className="tc-sharp tabular-nums w-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)]"
              />
              <textarea
                value={smsText}
                onChange={(e) => setSmsText(e.target.value)}
                rows={2}
                placeholder="Paste SMS text to scan..."
                className="tc-sharp w-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 text-sm text-[var(--tc-ink)] placeholder:text-[var(--tc-ink-muted)]"
                required
              />
              <button
                type="submit"
                className="tc-btn tc-sharp border border-[var(--tc-border)] bg-[#0087FF] dark:bg-[#16161a] px-5 py-2 text-sm font-medium text-white hover:opacity-90"
              >
                Analyze SMS
              </button>
              {smsResult && (
                <div className="border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-3 text-xs">
                  <div className="flex items-center justify-between font-medium text-[var(--tc-ink)]">
                    <span className="capitalize">Verdict: {smsResult.verdict}</span>
                    <span className="tabular-nums">Risk {smsResult.riskScore}/100</span>
                  </div>
                  {smsResult.matchedSignals.length > 0 && (
                    <p className="mt-1 text-[var(--tc-ink-muted)]">
                      {smsResult.matchedSignals.join(" · ")}
                    </p>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* 5. Testimonials (3 rows) */}
      <section className="space-y-6 pt-8">
        <h2 className="text-2xl font-medium text-[var(--tc-ink)]">Trusted by privacy-first teams</h2>
        <div className="divide-y divide-[var(--tc-border)] border-y border-[var(--tc-border)]">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="grid gap-6 py-8 md:grid-cols-12 md:items-center">
              <p className="text-base leading-relaxed text-[var(--tc-ink-2)] md:col-span-8">
                “{t.quote}”
              </p>
              <div className="flex items-center gap-3 md:col-span-4 md:justify-end">
                <span className="tc-sharp flex h-10 w-10 items-center justify-center border border-[var(--tc-border)] bg-[var(--tc-surface)] text-xs font-medium text-[var(--tc-ink)]">
                  {t.initials}
                </span>
                <div>
                  <p className="text-sm font-medium text-[var(--tc-ink)]">{t.name}</p>
                  <p className="text-xs text-[var(--tc-ink-muted)]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Download (3 platforms) */}
      <section id="download" className="space-y-8 pt-8">
        <div>
          <h2 className="text-3xl font-medium text-[var(--tc-ink)]">Run TruthCall everywhere</h2>
          <p className="mt-2 text-base text-[var(--tc-ink-2)]">
            Self-host the full stack or install native mobile screening.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="tc-card p-6 space-y-4">
            <h3 className="text-lg font-medium text-[var(--tc-ink)]">Web &amp; Self-Host</h3>
            <p className="text-sm text-[var(--tc-ink-2)]">
              PostgreSQL + Fastify API + Next.js portal packaged for Docker Compose.
            </p>
            <div className="flex items-center gap-2 border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 font-mono text-xs text-[var(--tc-ink-muted)]">
              <Terminal className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">docker compose --profile app up -d</span>
            </div>
          </div>

          <div className="tc-card p-6 space-y-4">
            <h3 className="text-lg font-medium text-[var(--tc-ink)]">Android APK</h3>
            <p className="text-sm text-[var(--tc-ink-2)]">
              Native Kotlin CallScreeningService with offline SQLite spam sync.
            </p>
            <a
              href="https://github.com/shettyadithyar76-prog/TruthCall/releases/latest/download/TruthCall.apk"
              target="_blank"
              rel="noreferrer"
              className="tc-sharp inline-block border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-2 text-xs font-medium text-[var(--tc-ink)] hover:border-[var(--tc-ink-muted)]"
            >
              Download APK from Releases →
            </a>
          </div>

          <div className="tc-card p-6 space-y-4">
            <h3 className="text-lg font-medium text-[var(--tc-ink)]">iOS CallKit</h3>
            <p className="text-sm text-[var(--tc-ink-2)]">
              Swift CXCallDirectoryProvider extension for on-device call blocking.
            </p>
            <div className="flex items-center gap-2 border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-2 font-mono text-xs text-[var(--tc-ink-muted)]">
              <Terminal className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">pnpm --filter @truthcall/mobile ios</span>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ (2 columns, 6 questions) */}
      <section id="faq" className="space-y-8 pt-8">
        <h2 className="text-3xl font-medium text-[var(--tc-ink)]">Frequently asked questions</h2>
        <div className="grid gap-8 md:grid-cols-2">
          {FAQS.map((item) => (
            <div key={item.q} className="space-y-2 border-t border-[var(--tc-border)] pt-5">
              <h3 className="text-base font-medium text-[var(--tc-ink)]">{item.q}</h3>
              <p className="text-sm leading-relaxed text-[var(--tc-ink-2)]">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="border-t border-[var(--tc-border)] pt-14 space-y-12">
        <div className="grid gap-8 sm:grid-cols-3">
          <div className="space-y-2.5 text-sm">
            <p className="font-medium text-[var(--tc-ink)]">Product</p>
            <ul className="space-y-2 text-[var(--tc-ink-muted)]">
              <li><a href="#lookup" className="hover:text-[var(--tc-ink)]">Number Lookup</a></li>
              <li><a href="#features" className="hover:text-[var(--tc-ink)]">Spam Feed &amp; SMS</a></li>
              <li><Link href="/dashboard" className="hover:text-[var(--tc-ink)]">Dashboard</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-medium text-[var(--tc-ink)]">Developers</p>
            <ul className="space-y-2 text-[var(--tc-ink-muted)]">
              <li><a href="#download" className="hover:text-[var(--tc-ink)]">Self-Hosting</a></li>
              <li><Link href="/dashboard" className="hover:text-[var(--tc-ink)]">API Keys &amp; Webhooks</Link></li>
              <li>
                <a
                  href="https://github.com/shettyadithyar76-prog/TruthCall"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--tc-ink)]"
                >
                  Source on GitHub
                </a>
              </li>
            </ul>
          </div>
          <div className="space-y-2.5 text-sm">
            <p className="font-medium text-[var(--tc-ink)]">Legal &amp; Community</p>
            <ul className="space-y-2 text-[var(--tc-ink-muted)]">
              <li>
                <a
                  href="https://github.com/shettyadithyar76-prog/TruthCall/releases"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--tc-ink)]"
                >
                  Releases (v0.1.0)
                </a>
              </li>
              <li><a href="#faq" className="hover:text-[var(--tc-ink)]">Privacy &amp; FAQ</a></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--tc-border)] pt-6 text-xs text-[var(--tc-ink-muted)]">
          <span>© {new Date().getFullYear()} TruthCall Contributors · AGPL-3.0</span>
          <div className="flex items-center gap-5">
            <a
              href="https://github.com/shettyadithyar76-prog/TruthCall"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--tc-ink)]"
            >
              GitHub
            </a>
            <a
              href="https://github.com/shettyadithyar76-prog/TruthCall/releases"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--tc-ink)]"
            >
              Releases
            </a>
          </div>
          <span>Zero contact-book scraping</span>
        </div>

        <p className="select-none text-center text-[14vw] leading-none font-medium tracking-tighter text-[var(--tc-border)]">
          TruthCall
        </p>
      </footer>
      </div>
    </>
  );
}
