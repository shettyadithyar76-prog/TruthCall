"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { apiFetch, setStoredToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [country, setCountry] = useState("US");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"request" | "verify">("request");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<{ phoneE164: string }>("/v1/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone, defaultCountry: country })
      });
      setPhone(res.phoneE164);
      setStep("verify");
      setMessage("OTP sent. In local dev mode, check the API server log for your 6-digit code.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiFetch<{ token: string }>("/v1/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, code })
      });
      setStoredToken(res.token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    }
  }

  return (
    <div className="tc-card mx-auto max-w-md p-8">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0087FF]/10 text-[#0087FF]">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-[var(--tc-ink)]">Sign in with Phone OTP</h1>
          <p className="text-xs text-[var(--tc-ink-muted)]">Claim your Caller ID profile or manage your blocklist</p>
        </div>
      </div>

      {step === "request" ? (
        <form onSubmit={requestOtp} className="mt-6 space-y-4">
          <div className="flex gap-2">
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label="Country"
              className="rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-3 py-3 text-sm font-medium text-[var(--tc-ink)]"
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
              placeholder="+1 415 555 2671"
              className="tabular-nums flex-1 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-3 text-sm text-[var(--tc-ink)] focus:border-[#0087FF] focus:outline-none"
              required
            />
          </div>
          <button
            type="submit"
            className="tc-btn w-full rounded-xl bg-[#0087FF] py-3 text-sm font-semibold text-white hover:bg-[#0070D6] transition-colors"
          >
            Send Verification Code
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-6 space-y-4">
          <p className="tabular-nums text-xs font-medium text-[var(--tc-ink-2)]">
            Verifying <span className="font-semibold text-[var(--tc-ink)]">{phone}</span>
          </p>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit OTP code"
            maxLength={6}
            className="tabular-nums w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-3 text-center text-lg font-semibold tracking-widest text-[var(--tc-ink)] focus:border-[#0087FF] focus:outline-none"
            required
          />
          <button
            type="submit"
            className="tc-btn w-full rounded-xl bg-[#0087FF] py-3 text-sm font-semibold text-white hover:bg-[#0070D6] transition-colors"
          >
            Verify & Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("request");
              setCode("");
              setError(null);
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-[var(--tc-ink-muted)] hover:text-[var(--tc-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Change phone number
          </button>
        </form>
      )}

      {message && (
        <p className="mt-4 rounded-xl bg-[#0087FF]/12 px-3.5 py-2.5 text-xs font-medium text-[#0087FF] dark:text-[#38bdf8]">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
