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
    a: "You can sign in using Email OTP (via Resend or self-hosted FreeResend) or Phone SMS OTP (console mode in dev, Android SMS Gateway (sms-gate.app) in production)."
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
  );
}
