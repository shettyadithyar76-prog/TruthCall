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

  const options: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon }
  ];

  return (
    <div
      role="group"
      aria-label="Theme"
      className="tc-sharp inline-flex items-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)] p-0.5 font-display"
    >
      {options.map(({ id, label, icon: Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => selectMode(id)}
            title={`${label} theme`}
            aria-label={`${label} theme`}
            aria-pressed={active}
            className={`tc-sharp inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
              active
                ? "bg-[#0e7a5f] text-[#fcfcfd] dark:bg-[var(--tc-surface)] dark:text-[#faf8f9]"
                : "text-[var(--tc-ink-muted)] hover:text-[var(--tc-ink)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
