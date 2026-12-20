"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type ThemeMode = "light" | "dark";

function applyTheme(mode: ThemeMode) {
  const isDark = mode === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    const saved = localStorage.getItem("truthcall_theme");
    const initial: ThemeMode = saved === "dark" ? "dark" : "light";
    setMode(initial);
    applyTheme(initial);
  }, []);

  function selectMode(next: ThemeMode) {
    setMode(next);
    localStorage.setItem("truthcall_theme", next);
    applyTheme(next);
  }

  const isDark = mode === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      title={`Switch to ${isDark ? "light" : "dark"} theme`}
      onClick={() => selectMode(isDark ? "light" : "dark")}
      className="relative inline-flex h-7 w-14 shrink-0 cursor-pointer items-center justify-between rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] px-1.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7a5f]"
    >
      <Sun className={`h-3.5 w-3.5 transition-opacity ${isDark ? "opacity-40 text-[var(--tc-ink-muted)]" : "opacity-0"}`} />
      <Moon className={`h-3.5 w-3.5 transition-opacity ${isDark ? "opacity-0" : "opacity-50 text-[var(--tc-ink-muted)]"}`} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0e7a5f] text-[#fcfcfd] shadow-sm dark:bg-[#c8303a]"
        style={{
          animation: isDark
            ? "tc-squash-slide-right 360ms cubic-bezier(0.34, 1.3, 0.64, 1) forwards"
            : "tc-squash-slide-left 360ms cubic-bezier(0.34, 1.3, 0.64, 1) forwards"
        }}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}
