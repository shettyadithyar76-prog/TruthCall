"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
}

export function CopyButton({ value, label, className = "" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={copied ? "Copied!" : `Copy ${label ?? value}`}
      aria-label={copied ? "Copied" : `Copy ${label ?? value}`}
      className={`inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--tc-ink-muted)] hover:border-[var(--tc-accent)] hover:text-[var(--tc-ink)] transition-colors ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
          <span>Copied</span>
        </>
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}
