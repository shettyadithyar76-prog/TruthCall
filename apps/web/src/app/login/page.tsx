"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { ShieldCheck, ArrowLeft, Mail } from "lucide-react";
import { apiFetch, getStoredToken, setStoredToken } from "@/lib/api";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { OtpInput } from "@/components/OtpInput";

export default function LoginPage() {
  const router = useRouter();
  const [country, setCountry] = useState("US");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"request" | "verify">("request");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function completeLogin(token: string) {
    setStoredToken(token);
    const params = new URLSearchParams(window.location.search);
    if (params.get("redirect") === "mobile") {
      window.location.href = `truthcall://auth?token=${encodeURIComponent(token)}`;
      return;
    }
    router.push("/dashboard");
  }

  useEffect(() => {
    const existing = getStoredToken();
    if (existing) {
      const params = new URLSearchParams(window.location.search);
      if (params.get("redirect") === "mobile") {
        window.location.href = `truthcall://auth?token=${encodeURIComponent(existing)}`;
        return;
      }
      router.replace("/dashboard");
    }
  }, [router]);

  async function signInWithGoogle() {
    setError(null);
    setMessage(null);
    if (!isFirebaseConfigured()) {
      setError("Google Sign-In is not configured yet.");
      return;
    }
    setBusy(true);
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const res = await apiFetch<{ token: string }>("/v1/auth/firebase", {
        method: "POST",
        body: JSON.stringify({ idToken })
      });
      completeLogin(res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google Sign-In failed");
    } finally {
      setBusy(false);
    }
  }

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ phoneE164: string; email: string }>("/v1/auth/otp/email/request", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), phone, defaultCountry: country })
      });
      setPhone(res.phoneE164);
      setStep("verify");
      setMessage(`6-digit OTP sent to ${res.email}.`);
    } catch (err) {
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
      const res = await apiFetch<{ token: string }>("/v1/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, code: finalCode })
      });
      completeLogin(res.token);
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
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--tc-accent)]/12 text-[var(--tc-accent)]">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-[var(--tc-ink)]">Sign in to TruthCall</h1>
          <p className="text-xs text-[var(--tc-ink-muted)]">Continue with Google or Email OTP</p>
        </div>
      </div>

      {step === "request" ? (
        <div className="mt-6 space-y-5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void signInWithGoogle()}
            className="tc-btn inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] py-3 text-sm font-semibold text-[var(--tc-ink)] hover:border-[var(--tc-accent)] disabled:opacity-50 transition-colors"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-[var(--tc-ink-muted)]">
            <span className="h-px flex-1 bg-[var(--tc-border)]" />
            or Email OTP
            <span className="h-px flex-1 bg-[var(--tc-border)]" />
          </div>

          <form onSubmit={requestOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium text-[var(--tc-ink-2)]">
                Email address (receives 6-digit code)
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-3 text-sm text-[var(--tc-ink)] focus:border-[var(--tc-accent)] focus:outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-phone" className="block text-xs font-medium text-[var(--tc-ink-2)]">
                Phone number to link with your Caller ID
              </label>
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
                  id="login-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 415 555 2671"
                  className="tabular-nums flex-1 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-4 py-3 text-sm text-[var(--tc-ink)] focus:border-[var(--tc-accent)] focus:outline-none"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="tc-btn inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--tc-accent)] py-3 text-sm font-semibold text-[var(--tc-accent-ink)] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <Mail className="h-4 w-4" />
              {busy ? "Sending…" : "Send Email OTP"}
            </button>
          </form>
        </div>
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
            className="tc-btn w-full rounded-full bg-[var(--tc-accent)] py-3 text-sm font-semibold text-[var(--tc-accent-ink)] hover:opacity-90 disabled:opacity-50 transition-opacity"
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
            <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
          </button>
        </form>
      )}

      {message && (
        <p className="mt-4 rounded-xl bg-[var(--tc-accent)]/12 px-3.5 py-2.5 text-xs font-medium text-[var(--tc-accent)]">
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
