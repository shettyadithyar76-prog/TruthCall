"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult
} from "firebase/auth";
import { ShieldCheck, ArrowLeft, Mail, Smartphone } from "lucide-react";
import { normalizePhoneNumber, type CountryCode } from "@truthcall/shared";
import { apiFetch, setStoredToken } from "@/lib/api";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { OtpInput } from "@/components/OtpInput";

export default function LoginPage() {
  const router = useRouter();
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [country, setCountry] = useState("US");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"request" | "verify">("request");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      if (channel === "email") {
        const res = await apiFetch<{ phoneE164: string; email: string }>("/v1/auth/otp/email/request", {
          method: "POST",
          body: JSON.stringify({ email: email.trim(), phone, defaultCountry: country })
        });
        setPhone(res.phoneE164);
        setStep("verify");
        setMessage(`6-digit OTP sent to ${res.email}.`);
      } else if (
        process.env.NEXT_PUBLIC_PHONE_AUTH_MODE !== "gateway" &&
        isFirebaseConfigured()
      ) {
        const normalized = normalizePhoneNumber(phone, country as CountryCode);
        if (!normalized) {
          throw new Error("Enter a valid phone number.");
        }
        const auth = getFirebaseAuth();
        if (!recaptchaRef.current) {
          recaptchaRef.current = new RecaptchaVerifier(auth, "recaptcha-container", {
            size: "invisible"
          });
        }
        const confirmation = await signInWithPhoneNumber(
          auth,
          normalized.e164,
          recaptchaRef.current
        );
        confirmationRef.current = confirmation;
        setPhone(normalized.e164);
        setStep("verify");
        setMessage(`6-digit SMS OTP sent to ${normalized.e164}.`);
      } else {
        const res = await apiFetch<{ phoneE164: string }>("/v1/auth/otp/request", {
          method: "POST",
          body: JSON.stringify({ phone, defaultCountry: country })
        });
        setPhone(res.phoneE164);
        setStep("verify");
        setMessage(`6-digit SMS OTP sent to ${res.phoneE164}.`);
      }
    } catch (err) {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear();
        recaptchaRef.current = null;
      }
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setBusy(false);
    }
  }

  async function submitOtpCode(rawCode: string) {
    const finalCode = rawCode.trim();
    if (finalCode.length !== 6 || busy) return;
    setError(null);
    setBusy(true);
    try {
      if (channel === "sms" && confirmationRef.current) {
        const cred = await confirmationRef.current.confirm(finalCode);
        const idToken = await cred.user.getIdToken();
        const res = await apiFetch<{ token: string }>("/v1/auth/firebase", {
          method: "POST",
          body: JSON.stringify({ idToken })
        });
        setStoredToken(res.token);
        router.push("/dashboard");
      } else {
        const res = await apiFetch<{ token: string }>("/v1/auth/otp/verify", {
          method: "POST",
          body: JSON.stringify({ phone, code: finalCode })
        });
        setStoredToken(res.token);
        router.push("/dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    await submitOtpCode(code);
  }

  return (
    <div className="tc-card mx-auto max-w-md p-8">
      <div className="flex items-center gap-2.5">
        <span className="tc-sharp inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0e7a5f]/12 text-[#0e7a5f] dark:bg-[#16161a] dark:text-[#faf8f9]">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-[var(--tc-ink)]">Sign in to TruthCall</h1>
          <p className="text-xs text-[var(--tc-ink-muted)]">Verify via Email OTP or Phone SMS</p>
        </div>
      </div>

      {step === "request" ? (
        <form onSubmit={requestOtp} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-1">
            <button
              type="button"
              onClick={() => setChannel("email")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                channel === "email"
                  ? "bg-[var(--tc-surface)] text-[#0e7a5f] dark:text-[#faf8f9] shadow-xs"
                  : "text-[var(--tc-ink-muted)] hover:text-[var(--tc-ink)]"
              }`}
            >
              <Mail className="h-3.5 w-3.5" /> Email OTP
            </button>
            <button
              type="button"
              onClick={() => setChannel("sms")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                channel === "sms"
                  ? "bg-[var(--tc-surface)] text-[#0e7a5f] dark:text-[#faf8f9] shadow-xs"
                  : "text-[var(--tc-ink-muted)] hover:text-[var(--tc-ink)]"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> Phone SMS
            </button>
          </div>

          {channel === "email" && (
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-3 text-sm text-[var(--tc-ink)] focus:border-[#0087FF] focus:outline-none"
              required
            />
          )}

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
            disabled={busy}
            className="tc-btn tc-sharp w-full rounded-full bg-[#0e7a5f] dark:bg-[#16161a] dark:border dark:border-[#222325] py-3 text-sm font-semibold text-[#fcfcfd] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {busy ? "Sending…" : "Send Verification Code"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-6 space-y-4">
          <p className="tabular-nums text-xs font-medium text-[var(--tc-ink-2)]">
            Verifying <span className="font-semibold text-[var(--tc-ink)]">{phone}</span>
          </p>
          <OtpInput
            value={code}
            onChange={setCode}
            onComplete={(completed) => void submitOtpCode(completed)}
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy}
            className="tc-btn tc-sharp w-full rounded-full bg-[#0e7a5f] dark:bg-[#16161a] dark:border dark:border-[#222325] py-3 text-sm font-semibold text-[#fcfcfd] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {busy ? "Verifying…" : "Verify & Sign In"}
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
      <div id="recaptcha-container" />
    </div>
  );
}
