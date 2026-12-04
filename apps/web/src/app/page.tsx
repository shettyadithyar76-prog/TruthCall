"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck, Search, Flag, BadgeCheck, EyeOff } from "lucide-react";
import type { LookupResponse, SpamCategory } from "@truthcall/shared";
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

export default function LookupPage() {
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("US");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResponse | null>(null);

  const [reportCategory, setReportCategory] = useState<SpamCategory>("scam");
  const [reportComment, setReportComment] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setReportStatus(null);
    setLoading(true);
    try {
      const encoded = encodeURIComponent(phone.trim());
      const data = await apiFetch<LookupResponse>(`/v1/lookup/${encoded}?country=${country}`);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    setReportStatus(null);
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
      setReportStatus("Report submitted. Thank you for protecting the community.");
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : "Sign in required to submit reports.");
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Privacy-First Caller ID & Spam Lookup
        </h1>
        <p className="mt-2 text-slate-400">
          100% open-source, zero contact-book scraping. Look up any number or report spam to protect the community.
        </p>

        <form onSubmit={handleLookup} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            aria-label="Default Country"
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white focus:border-sky-500 focus:outline-none"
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
            placeholder="Enter phone number (e.g. +1 415 555 2671)"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3 font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60 transition-colors"
          >
            <Search className="h-4 w-4" />
            {loading ? "Searching..." : "Lookup"}
          </button>
        </form>

        {error && (
          <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-sm text-rose-300">
            {error}
          </p>
        )}
      </section>

      {result && (
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {result.country ?? "International"} • {result.e164}
                </p>
                <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold text-white">
                  {result.unlisted ? (
                    <>
                      <EyeOff className="h-5 w-5 text-slate-400" /> Unlisted Number
                    </>
                  ) : (
                    <>
                      {result.displayName ?? "Unknown Caller"}
                      {result.isVerified && <BadgeCheck className="h-5 w-5 text-sky-400" />}
                    </>
                  )}
                </h2>
                {result.isBusiness && result.businessCategory && (
                  <span className="mt-2 inline-block rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
                    Business: {result.businessCategory}
                  </span>
                )}
              </div>

              <div className="text-right">
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
                    result.spamScore >= 70
                      ? "bg-rose-500/20 text-rose-300"
                      : result.spamScore >= 30
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {result.spamScore >= 50 ? (
                    <ShieldAlert className="h-4 w-4" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  Spam Score: {result.spamScore}/100
                </div>
                <p className="mt-1 text-xs text-slate-400">{result.reportCount} community reports</p>
              </div>
            </div>

            {result.topCategory && (
              <div className="mt-5 border-t border-slate-800 pt-4 text-sm text-slate-300">
                Top reported category:{" "}
                <span className="rounded bg-slate-800 px-2 py-0.5 font-medium text-white">
                  {result.topCategory}
                </span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleReport}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4"
          >
            <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
              <Flag className="h-4 w-4 text-rose-400" /> Report Spam or Scam
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-400">Category</label>
              <select
                value={reportCategory}
                onChange={(e) => setReportCategory(e.target.value as SpamCategory)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Comment (optional)</label>
              <textarea
                value={reportComment}
                onChange={(e) => setReportComment(e.target.value)}
                maxLength={280}
                rows={2}
                placeholder="Briefly describe the call..."
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-400 transition-colors"
            >
              Submit Spam Report
            </button>
            {reportStatus && <p className="text-xs text-slate-300">{reportStatus}</p>}
          </form>
        </section>
      )}
    </div>
  );
}
