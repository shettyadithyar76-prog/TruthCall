"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setStoredToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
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
        body: JSON.stringify({ phone, defaultCountry: "US" })
      });
      setPhone(res.phoneE164);
      setStep("verify");
      setMessage("OTP sent! In local dev mode, check the API server console output for your 6-digit code.");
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
    <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
      <h1 className="text-2xl font-bold text-white">Sign in with Phone OTP</h1>
      <p className="mt-1 text-sm text-slate-400">
        Verify your number to claim your opt-in Caller ID profile, submit spam reports, or manage API keys.
      </p>

      {step === "request" ? (
        <form onSubmit={requestOtp} className="mt-6 space-y-4">
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 415 555 2671"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
            required
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-sky-500 py-3 font-semibold text-slate-950 hover:bg-sky-400"
          >
            Send Verification Code
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-6 space-y-4">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit OTP code"
            maxLength={6}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white tracking-widest"
            required
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-sky-500 py-3 font-semibold text-slate-950 hover:bg-sky-400"
          >
            Verify & Sign In
          </button>
        </form>
      )}

      {message && <p className="mt-4 text-xs text-sky-300">{message}</p>}
      {error && <p className="mt-4 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
