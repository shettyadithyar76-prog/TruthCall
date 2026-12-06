"use client";

import { useRef } from "react";

interface OtpInputProps {
  value: string;
  onChange: (code: string) => void;
  onComplete: (code: string) => void;
  disabled?: boolean;
}

export function OtpInput({ value, onChange, onComplete, disabled }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  function handleInput(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = digits.map((d, i) => (i === index ? "" : d)).join("");
      onChange(next);
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6);
      onChange(pasted);
      const focusIdx = Math.min(5, pasted.length - 1);
      refs.current[focusIdx]?.focus();
      if (pasted.length === 6) {
        onComplete(pasted);
      }
      return;
    }

    const nextArr = [...digits];
    nextArr[index] = cleaned;
    const next = nextArr.join("");
    onChange(next);

    if (index < 5) {
      refs.current[index + 1]?.focus();
    }
    if (next.length === 6 && /^\d{6}$/.test(next)) {
      onComplete(next);
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      const nextArr = [...digits];
      nextArr[index - 1] = "";
      onChange(nextArr.join(""));
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    refs.current[Math.min(5, pasted.length - 1)]?.focus();
    if (pasted.length === 6) {
      onComplete(pasted);
    }
  }

  return (
    <div className="grid grid-cols-6 gap-2" role="group" aria-label="6-digit verification code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1}`}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleInput(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.currentTarget.select()}
          className="tc-sharp tabular-nums h-12 w-full rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] text-center text-lg font-semibold text-[var(--tc-ink)] focus:border-[#0e7a5f] dark:focus:border-[#faf8f9] focus:outline-none disabled:opacity-50"
        />
      ))}
    </div>
  );
}
