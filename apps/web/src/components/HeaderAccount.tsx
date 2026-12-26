"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, User } from "lucide-react";
import { ApiError, apiFetch, getStoredToken, notifyAuthChanged, setStoredToken } from "@/lib/api";

interface AccountInfo {
  phoneE164: string | null;
  email: string | null;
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
  const pathname = usePathname();
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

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
          phoneE164: string | null;
          email?: string | null;
          profile: { displayName: string | null } | null;
        }>("/v1/profiles/me");
        if (active) {
          setAccount({
            phoneE164: me.phoneE164 ?? null,
            email: me.email ?? null,
            displayName: me.profile?.displayName ?? null
          });
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setStoredToken(null);
          if (active) setAccount(null);
        }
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
    if (pathname === "/login") return null;
    return (
      <Link
        href="/login"
        className="tc-btn font-display rounded-full bg-[var(--tc-accent)] px-4 py-1.5 font-medium text-[var(--tc-accent-ink)] hover:opacity-90 transition-opacity"
      >
        Sign In
      </Link>
    );
  }

  const label = account.displayName?.trim() || account.phoneE164 || account.email || "Account";
  const initials = getInitials(account.displayName);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="tc-btn inline-flex items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] py-1 pl-1.5 pr-3 text-xs font-semibold text-[var(--tc-ink)] hover:border-[var(--tc-accent)] transition-colors"
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--tc-accent)] text-[11px] font-bold text-[var(--tc-accent-ink)]">
          {initials ?? <User className="h-3.5 w-3.5" />}
        </span>
        <span className="max-w-[120px] truncate">{label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="tc-origin-menu tc-sharp absolute right-0 mt-2 w-48 rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-surface)] p-1.5 shadow-xl z-50">
          <Link
            href="/dashboard"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2 text-xs font-medium text-[var(--tc-ink)] hover:bg-[var(--tc-surface-soft)]"
          >
            Dashboard
          </Link>
          <Link
            href="/community"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2 text-xs font-medium text-[var(--tc-ink)] hover:bg-[var(--tc-surface-soft)]"
          >
            Community Directory
          </Link>
          <button
            type="button"
            onClick={() => {
              setStoredToken(null);
              notifyAuthChanged();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-[var(--tc-surface-soft)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
