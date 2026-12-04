import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "TruthCall — Open-Source Caller ID & Spam Protection",
  description: "Privacy-first, community-powered caller ID, reverse phone lookup, and spam protection."
};

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('truthcall_theme')||'system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="software" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <header className="sticky top-0 z-20 border-b border-[var(--tc-border)] bg-[var(--tc-surface)]/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3.5">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--tc-ink)]">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0087FF] text-white shadow-xs">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              TruthCall
            </Link>
            <nav className="flex items-center gap-4 sm:gap-5 text-sm font-medium text-[var(--tc-ink-2)]">
              <Link href="/" className="hover:text-[#0087FF] transition-colors">
                Lookup
              </Link>
              <Link href="/dashboard" className="hover:text-[#0087FF] transition-colors">
                Dashboard
              </Link>
              <ThemeToggle />
              <Link
                href="/login"
                className="tc-btn rounded-full bg-[#0087FF] px-4 py-1.5 font-semibold text-white hover:bg-[#0070D6] transition-colors"
              >
                Sign In
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">{children}</main>

        <footer className="border-t border-[var(--tc-border)] bg-[var(--tc-surface)] py-5 text-center text-xs text-[var(--tc-ink-muted)]">
          TruthCall • Open-Source (AGPL-3.0) • Zero contact-book scraping
        </footer>
      </body>
    </html>
  );
}
