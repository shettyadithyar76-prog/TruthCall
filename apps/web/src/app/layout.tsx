import type { Metadata } from "next";
import { Host_Grotesk } from "next/font/google";
import Link from "next/link";
import { Shield } from "lucide-react";
import { HeaderAccount } from "@/components/HeaderAccount";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-host-grotesk",
  display: "swap"
});

export const metadata: Metadata = {
  title: "TruthCall — Open-Source Caller ID & Spam Protection",
  description: "Privacy-first, community-powered caller ID, reverse phone lookup, and spam protection."
};

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('truthcall_theme')||'system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="software" className={hostGrotesk.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col overflow-x-hidden antialiased">
        <div className="border-b border-[var(--tc-border)] bg-[var(--tc-surface)] px-6 py-2 text-center text-xs text-[var(--tc-ink-muted)]">
          <a
            href="https://github.com/shettyadithyar76-prog/TruthCall/releases"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--tc-ink)] transition-colors"
          >
            TruthCall v0.1.0 is open-source (AGPL-3.0) — Read release notes →
          </a>
        </div>

        <header className="sticky top-3 z-20 mx-auto w-full max-w-[1376px] px-6 pt-3">
          <div className="tc-sharp flex items-center justify-between gap-4 border border-[var(--tc-border)] bg-[var(--tc-surface)]/95 px-5 py-3 rounded-2xl backdrop-blur">
            <Link href="/" className="flex items-center gap-2.5 text-base font-medium tracking-tight text-[var(--tc-ink)]">
              <span className="tc-sharp inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0087FF] dark:bg-[#16161a] dark:border dark:border-[#222325] text-white">
                <Shield className="h-4 w-4" />
              </span>
              TruthCall
            </Link>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--tc-ink-2)]">
              <Link href="/#lookup" className="hover:text-[var(--tc-ink)] transition-colors">
                Lookup
              </Link>
              <Link href="/#features" className="hover:text-[var(--tc-ink)] transition-colors">
                Features
              </Link>
              <Link href="/#download" className="hover:text-[var(--tc-ink)] transition-colors">
                Download
              </Link>
              <Link href="/#faq" className="hover:text-[var(--tc-ink)] transition-colors">
                FAQ
              </Link>
            </nav>

            <div className="flex items-center gap-3 text-sm">
              <Link
                href="/dashboard"
                className="hidden sm:inline-block font-medium text-[var(--tc-ink-2)] hover:text-[var(--tc-ink)] transition-colors"
              >
                Dashboard
              </Link>
              <ThemeToggle />
              <HeaderAccount />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1376px] flex-1 px-6 py-10">{children}</main>
      </body>
    </html>
  );
}
