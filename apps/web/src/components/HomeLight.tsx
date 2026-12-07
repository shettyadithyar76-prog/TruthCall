"use client";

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
import type { LookupResponse, SmsAnalysisResult, SpamCategory } from "@truthcall/shared";

export interface TruthCallHomeProps {
  phone: string;
  setPhone: (v: string) => void;
  country: string;
  setCountry: (v: string) => void;
  loading: boolean;
  error: string | null;
  result: LookupResponse | null;
  reportCategory: SpamCategory;
  setReportCategory: (v: SpamCategory) => void;
  reportComment: string;
  setReportComment: (v: string) => void;
  actionStatus: string | null;
  suggestOpen: boolean;
  setSuggestOpen: (v: boolean) => void;
  suggestedName: string;
  setSuggestedName: (v: string) => void;
  spamFeed: { phoneE164: string; spamScore: number; reportCount: number; topCategory: string | null }[];
  feedLoading: boolean;
  smsSender: string;
  setSmsSender: (v: string) => void;
  smsText: string;
  setSmsText: (v: string) => void;
  smsResult: SmsAnalysisResult | null;
  handleLookup: (e: React.FormEvent) => Promise<void>;
  handleQuickTry: (sample: string, c: string) => Promise<void>;
  handleBlockNumber: () => Promise<void>;
  handleSuggestName: (e: React.FormEvent) => Promise<void>;
  handleReport: (e: React.FormEvent) => Promise<void>;
  loadSpamFeed: () => Promise<void>;
  handleAnalyzeSms: (e: React.FormEvent) => Promise<void>;
  categories: SpamCategory[];
  testimonials: { quote: string; name: string; role: string; initials: string }[];
  faqs: { q: string; a: string }[];
}

export function HomeLight(props: TruthCallHomeProps) {
  const {
    phone,
    setPhone,
    country,
    setCountry,
    loading,
    error,
    result,
    reportCategory,
    setReportCategory,
    reportComment,
    setReportComment,
    actionStatus,
    suggestOpen,
    setSuggestOpen,
    suggestedName,
    setSuggestedName,
    spamFeed,
    feedLoading,
    smsSender,
    setSmsSender,
    smsText,
    setSmsText,
    smsResult,
    handleLookup,
    handleQuickTry,
    handleBlockNumber,
    handleSuggestName,
    handleReport,
    loadSpamFeed,
    handleAnalyzeSms,
    categories,
    testimonials,
    faqs
  } = props;

  const isHighSpam = (result?.spamScore ?? 0) >= 70;
  const isCaution = (result?.spamScore ?? 0) >= 30 && !isHighSpam;

  return (
    <div className="block dark:hidden space-y-24 pb-16 pt-12 lg:pt-24">
      {/* 3. Centered Hero */}
      <section id="lookup" className="text-center space-y-10">
        <div className="mx-auto max-w-2xl space-y-6">
          <h1 className="font-display text-[53px] leading-[1.04] font-medium tracking-tight text-black lg:text-[70px]">
            Know who is calling, before you pick up.
          </h1>
          <p className="mx-auto max-w-xl text-lg leading-relaxed text-[#383838]">
            Opt-in verified caller ID and real-time community spam protection. Built open-source with zero contact-book scraping.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1 font-display">
            <a
              href="#light-lookup-input"
              className="tc-btn rounded-full bg-[#0e7a5f] px-7 py-3 text-sm font-medium text-[#fcfcfd] hover:opacity-90 transition-opacity"
            >
              Search a number
            </a>
            <Link
              href="/dashboard"
              className="tc-btn rounded-full border border-[#cfd8d3] bg-[#f7fcf9] px-7 py-3 text-sm font-medium text-black hover:border-[#0e7a5f] transition-colors"
            >
              Open Dashboard
            </Link>
          </div>
        </div>

        {/* Staged UI Mockup */}
        <div className="rounded-[16px] bg-gradient-to-b from-[#dce7e2] to-[#cfd9d4] p-5 sm:p-10 shadow-[0_24px_60px_rgba(0,0,0,0.08)] text-left">
          <div className="rounded-[16px] border border-[#cfd8d3] bg-[#f7fcf9] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#cfd8d3] pb-4">
              <div>
                <h2 className="font-display text-lg font-medium text-black">TruthCall Lookup</h2>
                <p className="text-sm text-[#515151]">
                  Live community spam scoring and opt-in caller directory
                </p>
              </div>
              <span className="font-display rounded-full bg-[#e5eeea] px-3 py-1 text-xs font-medium text-[#0e7a5f]">
                Zero contact scraping
              </span>
            </div>

            <form onSubmit={handleLookup} className="flex flex-col gap-2.5 sm:flex-row font-display">
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                aria-label="Country"
                className="rounded-full border border-[#cfd8d3] bg-[#e5eeea] px-4 py-2.5 text-sm text-black focus:outline-none focus:border-[#0e7a5f]"
              >
                <option value="US">US (+1)</option>
                <option value="IN">IN (+91)</option>
                <option value="GB">GB (+44)</option>
                <option value="DE">DE (+49)</option>
                <option value="AU">AU (+61)</option>
              </select>
              <div className="flex flex-1 items-center gap-2 rounded-full border border-[#cfd8d3] bg-white px-4">
                <Phone className="h-4 w-4 shrink-0 text-[#515151]" />
                <input
                  id="light-lookup-input"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 415 858 6273"
                  className="tabular-nums w-full bg-transparent py-2.5 text-sm text-black placeholder:text-[#515151] focus:outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="tc-btn inline-flex items-center justify-center gap-2 rounded-full bg-[#0e7a5f] px-6 py-2.5 text-sm font-medium text-[#fcfcfd] hover:opacity-90 disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                {loading ? "Searching…" : "Search"}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs font-display text-[#515151]">
              <span>Quick-try:</span>
              {[
                { label: "+1 415 858 6273", c: "US" },
                { label: "+1 800 555 0199", c: "US" },
                { label: "+91 98765 43210", c: "IN" }
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => void handleQuickTry(s.label, s.c)}
                  className="tabular-nums rounded-full border border-[#cfd8d3] bg-[#e5eeea] px-3 py-1 text-black hover:border-[#0e7a5f] transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="rounded-[16px] border border-[#c8303a]/40 bg-[#c8303a]/10 px-4 py-3 text-sm text-[#c8303a]">
                {error}
              </div>
            )}

            {result ? (
              <div className="rounded-[16px] border border-[#cfd8d3] bg-[#edf7f2] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-xs uppercase tracking-wider text-[#515151] tabular-nums">
                      {result.country ?? "INTL"} · {result.e164}
                    </p>
                    <h3 className="font-display mt-1 flex items-center gap-2 text-xl font-medium text-black">
                      {result.unlisted ? "Unlisted Number" : result.displayName ?? "Unknown Caller"}
                      {result.isVerified && <BadgeCheck className="h-5 w-5 text-[#0e7a5f]" />}
                    </h3>
                  </div>

                  <span
                    className={`font-display tabular-nums rounded-full px-3.5 py-1 text-xs font-medium ${
                      isHighSpam
                        ? "bg-[#c8303a] text-white"
                        : isCaution
                        ? "bg-amber-600 text-white"
                        : "bg-[#0e7a5f] text-[#fcfcfd]"
                    }`}
                  >
                    {isHighSpam ? "High Risk" : isCaution ? "Caution" : "Safe"} · {result.spamScore}/100
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs font-display text-[#383838]">
                  {result.carrier && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#cfd8d3] bg-white px-3 py-1">
                      <Building2 className="h-3.5 w-3.5" /> {result.carrier}
                    </span>
                  )}
                  {result.lineType && (
                    <span className="rounded-full border border-[#cfd8d3] bg-white px-3 py-1">
                      {result.lineType}
                    </span>
                  )}
                  <span className="tabular-nums rounded-full border border-[#cfd8d3] bg-white px-3 py-1">
                    {result.reportCount} reports
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 font-display">
                  <button
                    type="button"
                    onClick={() => void handleBlockNumber()}
                    className="rounded-full border border-[#cfd8d3] bg-white px-4 py-1.5 text-xs font-medium text-black hover:border-[#0e7a5f]"
                  >
                    <Ban className="mr-1 inline h-3.5 w-3.5" />
                    Block
                  </button>
                  <button
                    type="button"
                    onClick={() => setSuggestOpen(!suggestOpen)}
                    className="rounded-full border border-[#cfd8d3] bg-white px-4 py-1.5 text-xs font-medium text-black hover:border-[#0e7a5f]"
                  >
                    Suggest Name
                  </button>
                </div>

                {suggestOpen && (
                  <form onSubmit={handleSuggestName} className="flex flex-wrap gap-2 font-display">
                    <input
                      type="text"
                      value={suggestedName}
                      onChange={(e) => setSuggestedName(e.target.value)}
                      placeholder="Suggest caller name…"
                      className="flex-1 rounded-full border border-[#cfd8d3] bg-white px-4 py-1.5 text-xs text-black focus:outline-none"
                      required
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-[#0e7a5f] px-4 py-1.5 text-xs font-medium text-[#fcfcfd]"
                    >
                      Save
                    </button>
                  </form>
                )}

                {actionStatus && <p className="text-xs text-[#0e7a5f]">{actionStatus}</p>}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[16px] border border-[#cfd8d3] bg-[#edf7f2] p-4 flex items-center justify-between">
                  <div>
                    <p className="font-display tabular-nums text-sm font-medium text-black">+1 415 858 6273</p>
                    <p className="text-xs text-[#515151]">AT&T Mobility LLC · Mobile</p>
                  </div>
                  <span className="font-display tabular-nums rounded-full bg-[#0e7a5f] px-3 py-1 text-xs font-medium text-[#fcfcfd]">
                    Safe · 0/100
                  </span>
                </div>
                <div className="rounded-[16px] border border-[#cfd8d3] bg-[#edf7f2] p-4 flex items-center justify-between">
                  <div>
                    <p className="font-display tabular-nums text-sm font-medium text-black">+1 800 555 0199</p>
                    <p className="text-xs text-[#515151]">Community flagged · Scam</p>
                  </div>
                  <span className="font-display tabular-nums rounded-full bg-[#c8303a] px-3 py-1 text-xs font-medium text-white">
                    84/100
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Key numbers */}
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-6 pt-2 sm:grid-cols-4 sm:divide-x sm:divide-[#cfd8d3]">
          {[
            { num: "0", label: "contacts scraped" },
            { num: "30d", label: "spam decay" },
            { num: "100%", label: "AGPL-3.0" },
            { num: "24/7", label: "offline blocklist" }
          ].map((item) => (
            <div key={item.label} className="px-4 text-center">
              <p className="font-display tabular-nums text-2xl font-medium text-black">{item.num}</p>
              <p className="text-sm text-[#515151]">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Features: 3 alternating rows */}
      <section id="features" className="space-y-20">
        {/* Row 1: Text left, UI right */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-display text-xs uppercase tracking-wider text-[#0e7a5f]">
              01 · Caller Intelligence
            </p>
            <h2 className="font-display text-3xl font-medium tracking-tight text-black">
              Opt-in identity and community spam reports.
            </h2>
            <p className="text-base leading-relaxed text-[#383838]">
              Claim your own verified profile without sharing your address book, or flag active scam and robocall campaigns in seconds.
            </p>
            <div className="flex items-center gap-2 text-sm text-[#515151]">
              <EyeOff className="h-4 w-4 text-[#0e7a5f]" />
              Zero phonebook uploads
            </div>
          </div>

          <div className="lg:col-span-7 rounded-[16px] bg-[#e5eeea] border border-[#cfd8d3] p-6">
            <div className="rounded-[16px] border border-[#cfd8d3] bg-[#f7fcf9] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display flex items-center gap-2 text-sm font-medium text-black">
                  <Flag className="h-4 w-4 text-[#c8303a]" />
                  Report Spam Number
                </h3>
                <span className="font-display tabular-nums text-xs text-[#515151]">
                  Target: {result?.e164 ?? phone}
                </span>
              </div>

              <form onSubmit={handleReport} className="space-y-3 font-display">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <select
                    value={reportCategory}
                    onChange={(e) => setReportCategory(e.target.value as SpamCategory)}
                    className="rounded-full border border-[#cfd8d3] bg-[#e5eeea] px-4 py-2 text-sm text-black focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={reportComment}
                    onChange={(e) => setReportComment(e.target.value)}
                    placeholder="Optional note (e.g. Fake bank KYC)"
                    className="rounded-full border border-[#cfd8d3] bg-white px-4 py-2 text-sm text-black placeholder:text-[#515151] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!result}
                  className="tc-btn rounded-full bg-[#0e7a5f] px-5 py-2 text-xs font-medium text-[#fcfcfd] hover:opacity-90 disabled:opacity-40"
                >
                  {result ? `Submit report for ${result.e164}` : "Run a lookup above to report"}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Row 2: UI left, Text right */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-7 rounded-[16px] bg-[#e5eeea] border border-[#cfd8d3] p-6">
            <div className="rounded-[16px] border border-[#cfd8d3] bg-[#f7fcf9] p-5 space-y-4">
              <div className="flex items-center justify-between font-display">
                <h3 className="flex items-center gap-2 text-sm font-medium text-black">
                  <ShieldAlert className="h-4 w-4 text-[#c8303a]" />
                  Live Community Spam Feed
                </h3>
                <button
                  type="button"
                  onClick={() => void loadSpamFeed()}
                  className="inline-flex items-center gap-1 rounded-full border border-[#cfd8d3] bg-[#e5eeea] px-3 py-1 text-xs text-black hover:border-[#0e7a5f]"
                >
                  <RefreshCw className={`h-3 w-3 ${feedLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              </div>

              {spamFeed.length === 0 ? (
                <p className="text-sm text-[#515151]">
                  No active spam reports yet — submit one above to populate the feed.
                </p>
              ) : (
                <div className="space-y-2 font-display">
                  {spamFeed.map((item) => (
                    <button
                      key={item.phoneE164}
                      type="button"
                      onClick={() => void handleQuickTry(item.phoneE164, "US")}
                      className="flex w-full items-center justify-between rounded-[16px] border border-[#cfd8d3] bg-[#edf7f2] px-4 py-2.5 text-left hover:border-[#0e7a5f]"
                    >
                      <div>
                        <p className="tabular-nums text-sm font-medium text-black">{item.phoneE164}</p>
                        <p className="text-xs text-[#515151]">
                          {item.topCategory ?? "spam"} · {item.reportCount} reports
                        </p>
                      </div>
                      <span className="tabular-nums rounded-full bg-[#c8303a] px-3 py-0.5 text-xs font-medium text-white">
                        {item.spamScore}/100
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="order-1 lg:order-2 space-y-4 lg:col-span-5">
            <p className="font-display text-xs uppercase tracking-wider text-[#0e7a5f]">
              02 · Time-Decay Scoring
            </p>
            <h2 className="font-display text-3xl font-medium tracking-tight text-black">
              Scores fade when campaigns stop.
            </h2>
            <p className="text-base leading-relaxed text-[#383838]">
              Every spam score decays exponentially with a 30-day half-life so recycled phone numbers recover naturally while active fraud spikes fast.
            </p>
          </div>
        </div>

        {/* Row 3: Text left, UI right */}
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-display text-xs uppercase tracking-wider text-[#0e7a5f]">
              03 · SMS Protection
            </p>
            <h2 className="font-display text-3xl font-medium tracking-tight text-black">
              On-device phishing & OTP scam detection.
            </h2>
            <p className="text-base leading-relaxed text-[#383838]">
              Analyze suspicious texts locally using deterministic heuristics and sender reputation — your private messages never leave your device.
            </p>
          </div>

          <div className="lg:col-span-7 rounded-[16px] bg-[#e5eeea] border border-[#cfd8d3] p-6">
            <div className="rounded-[16px] border border-[#cfd8d3] bg-[#f7fcf9] p-5 space-y-4">
              <h3 className="font-display flex items-center gap-2 text-sm font-medium text-black">
                <MessageSquareWarning className="h-4 w-4 text-[#0e7a5f]" />
                SMS Spam Checker
              </h3>

              <form onSubmit={handleAnalyzeSms} className="space-y-3 font-display">
                <input
                  type="text"
                  value={smsSender}
                  onChange={(e) => setSmsSender(e.target.value)}
                  placeholder="Optional sender phone (e.g. +18005550199)"
                  className="w-full rounded-full border border-[#cfd8d3] bg-white px-4 py-2 text-sm text-black placeholder:text-[#515151] focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={smsText}
                  onChange={(e) => setSmsText(e.target.value)}
                  placeholder="Paste SMS text to scan for phishing links or urgency cues…"
                  className="w-full rounded-[16px] border border-[#cfd8d3] bg-white px-4 py-2.5 text-sm text-black placeholder:text-[#515151] focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  className="tc-btn rounded-full bg-[#0e7a5f] px-5 py-2 text-xs font-medium text-[#fcfcfd] hover:opacity-90"
                >
                  Analyze SMS
                </button>
              </form>

              {smsResult && (
                <div className="rounded-[16px] border border-[#cfd8d3] bg-[#edf7f2] p-3.5 text-sm">
                  <p className="font-display font-medium text-black">
                    Verdict: <span className="uppercase">{smsResult.verdict}</span> ({smsResult.riskScore}/100)
                  </p>
                  {smsResult.matchedSignals.length > 0 && (
                    <p className="mt-1 text-xs text-[#515151]">
                      Signals: {smsResult.matchedSignals.join(" · ")}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Testimonials */}
      <section className="space-y-6">
        <div className="space-y-1">
          <p className="font-display text-xs uppercase tracking-wider text-[#0e7a5f]">Community</p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-black">
            Trusted by privacy-first teams.
          </h2>
        </div>

        <div className="space-y-4">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="rounded-[16px] border border-[#cfd8d3] bg-[#e5eeea] p-6 grid gap-6 md:grid-cols-12 md:items-center"
            >
              <p className="text-lg leading-relaxed text-[#383838] md:col-span-8">“{t.quote}”</p>
              <div className="flex items-center gap-3 md:col-span-4 md:justify-end font-display">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0e7a5f] text-xs font-medium text-[#fcfcfd]">
                  {t.initials}
                </span>
                <div>
                  <p className="text-sm font-medium text-black">{t.name}</p>
                  <p className="text-xs text-[#515151]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Download */}
      <section id="download" className="space-y-6">
        <div className="space-y-1">
          <p className="font-display text-xs uppercase tracking-wider text-[#0e7a5f]">Platforms</p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-black">
            Run TruthCall everywhere.
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-[16px] border border-[#cfd8d3] bg-[#e5eeea] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <h3 className="font-display text-lg font-medium text-black">Android (Expo / APK)</h3>
              <p className="text-sm text-[#383838]">
                Offline SQLite blocklist + CallScreeningService caller identification.
              </p>
            </div>
            <div className="space-y-3 font-display">
              <a
                href="https://github.com/shettyadithyar76-prog/TruthCall/releases/latest/download/TruthCall.apk"
                target="_blank"
                rel="noreferrer"
                className="tc-btn inline-flex w-full items-center justify-center rounded-full bg-[#0e7a5f] px-4 py-2.5 text-xs font-medium text-[#fcfcfd] hover:opacity-90"
              >
                Download APK
              </a>
              <code className="block rounded-[16px] border border-[#cfd8d3] bg-[#f7fcf9] px-3 py-2 text-[11px] text-[#383838] overflow-x-auto">
                pnpm --filter @truthcall/mobile android
              </code>
            </div>
          </div>

          <div className="rounded-[16px] border border-[#cfd8d3] bg-[#e5eeea] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <h3 className="font-display text-lg font-medium text-black">iOS (CallKit)</h3>
              <p className="text-sm text-[#383838]">
                Call Blocking & Identification directory extension synced on demand.
              </p>
            </div>
            <div className="space-y-3 font-display">
              <a
                href="https://github.com/shettyadithyar76-prog/TruthCall"
                target="_blank"
                rel="noreferrer"
                className="tc-btn inline-flex w-full items-center justify-center rounded-full border border-[#cfd8d3] bg-[#f7fcf9] px-4 py-2.5 text-xs font-medium text-black hover:border-[#0e7a5f]"
              >
                Build iOS Client
              </a>
              <code className="block rounded-[16px] border border-[#cfd8d3] bg-[#f7fcf9] px-3 py-2 text-[11px] text-[#383838] overflow-x-auto">
                pnpm --filter @truthcall/mobile ios
              </code>
            </div>
          </div>

          <div className="rounded-[16px] border border-[#cfd8d3] bg-[#e5eeea] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <h3 className="font-display text-lg font-medium text-black">Self-Hosted (Docker)</h3>
              <p className="text-sm text-[#383838]">
                Deploy API, Web, PostgreSQL, and Redis on your own infrastructure.
              </p>
            </div>
            <div className="space-y-3 font-display">
              <Link
                href="/dashboard"
                className="tc-btn inline-flex w-full items-center justify-center rounded-full border border-[#cfd8d3] bg-[#f7fcf9] px-4 py-2.5 text-xs font-medium text-black hover:border-[#0e7a5f]"
              >
                API Keys & Webhooks
              </Link>
              <code className="flex items-center gap-1.5 rounded-[16px] border border-[#cfd8d3] bg-[#f7fcf9] px-3 py-2 text-[11px] text-[#383838] overflow-x-auto">
                <Terminal className="h-3.5 w-3.5 shrink-0 text-[#0e7a5f]" />
                docker compose up -d
              </code>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section id="faq" className="space-y-6">
        <div className="space-y-1">
          <p className="font-display text-xs uppercase tracking-wider text-[#0e7a5f]">FAQ</p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-black">
            Frequently asked questions
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {faqs.map((item) => (
            <div key={item.q} className="rounded-[16px] border border-[#cfd8d3] bg-[#e5eeea] p-6 space-y-2">
              <h3 className="font-display text-base font-medium text-black">{item.q}</h3>
              <p className="text-sm leading-relaxed text-[#383838]">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="space-y-12 pt-10">
        <div className="grid gap-8 border-t border-[#cfd8d3] pt-10 sm:grid-cols-3 font-display">
          <div className="space-y-2 text-sm">
            <p className="font-medium text-black">Product</p>
            <ul className="space-y-1.5 text-[#515151]">
              <li><a href="#lookup" className="hover:text-black">Phone Lookup</a></li>
              <li><a href="#features" className="hover:text-black">Spam Scoring</a></li>
              <li><a href="#download" className="hover:text-black">Mobile Apps</a></li>
            </ul>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-medium text-black">Developers</p>
            <ul className="space-y-1.5 text-[#515151]">
              <li><Link href="/dashboard" className="hover:text-black">API Keys & Webhooks</Link></li>
              <li><a href="https://github.com/shettyadithyar76-prog/TruthCall" target="_blank" rel="noreferrer" className="hover:text-black">Source Code</a></li>
              <li><a href="#faq" className="hover:text-black">Self-Hosting FAQ</a></li>
            </ul>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-medium text-black">Legal</p>
            <ul className="space-y-1.5 text-[#515151]">
              <li><span>AGPL-3.0 License</span></li>
              <li><span>Zero Contact Scraping</span></li>
              <li><Link href="/login" className="hover:text-black">Account & Deletion</Link></li>
            </ul>
          </div>
        </div>

        <p className="font-display select-none text-center text-[14vw] leading-none font-medium tracking-tighter text-[#cfd8d3]">
          TruthCall
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#cfd8d3] pt-6 text-xs font-display text-[#515151]">
          <span>© {new Date().getFullYear()} TruthCall · Open-Source (AGPL-3.0)</span>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/shettyadithyar76-prog/TruthCall"
              target="_blank"
              rel="noreferrer"
              className="hover:text-black"
            >
              GitHub
            </a>
            <a
              href="https://github.com/shettyadithyar76-prog/TruthCall/releases"
              target="_blank"
              rel="noreferrer"
              className="hover:text-black"
            >
              Releases
            </a>
          </div>
          <span>Zero contact-book scraping</span>
        </div>
      </footer>
    </div>
  );
}
