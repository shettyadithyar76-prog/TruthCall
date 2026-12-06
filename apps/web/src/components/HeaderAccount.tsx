"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { apiFetch, getStoredToken } from "@/lib/api";

interface AccountInfo {
  phoneE164: string;
  displayName: string | null;
}

function getInitials(name: string | null): string | null {
  if (!name?.trim()) return null;
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function HeaderAccount() {
  const [account, setAccount] = useState<AccountInfo | null>(null);

  useEffect(() => {
    let active = true;

    async function syncAccount() {
      const token = getStoredToken();
      if (!token) {
        if (active) setAccount(null);
        return;
      }
      try {
        const me = await apiFetch<{
          phoneE164: string;
          profile: { displayName: string | null } | null;
        }>("/v1/profiles/me");
        if (active) {
          setAccount({
            phoneE164: me.phoneE164,
            displayName: me.profile?.displayName ?? null
          });
        }
      } catch {
        if (active) setAccount(null);
      }
    }

    void syncAccount();
    window.addEventListener("truthcall-auth-changed", syncAccount);
    window.addEventListener("storage", syncAccount);
    return () => {
      active = false;
      window.removeEventListener("truthcall-auth-changed", syncAccount);
      window.removeEventListener("storage", syncAccount);
    };
  }, []);

  if (!account) {
    return (
      <Link
        href="/login"
        className="tc-btn tc-sharp font-display rounded-full bg-[#0e7a5f] px-4 py-1.5 font-medium text-[#fcfcfd] hover:opacity-90 dark:border dark:border-[#222325] dark:bg-[#16161a] transition-opacity"
      >
        Sign In
      </Link>
    );
  }

  const label = account.displayName?.trim() || account.phoneE164;
  const initials = getInitials(account.displayName);

  return (
    <Link
      href="/dashboard"
      className="tc-btn inline-flex items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] py-1 pl-1.5 pr-3.5 text-xs font-semibold text-[var(--tc-ink)] hover:border-[#0087FF] transition-colors"
    >
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0087FF] text-[11px] font-bold text-white">
        {initials ?? <User className="h-3.5 w-3.5" />}
      </span>
      <span className="max-w-[120px] truncate">{label}</span>
    </Link>
  );
}
