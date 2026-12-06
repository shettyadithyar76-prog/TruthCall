import type { Metadata } from "next";
import { EB_Garamond, Host_Grotesk } from "next/font/google";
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

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-eb-garamond",
  display: "swap"
});

export const metadata: Metadata = {
  title: "TruthCall — Open-Source Caller ID & Spam Protection",
  description: "Privacy-first, community-powered caller ID, reverse phone lookup, and spam protection."
};

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('truthcall_theme');var d=m==='dark';document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-type="software"
      className={`${hostGrotesk.variable} ${ebGaramond.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col overflow-x-hidden antialiased">
        <div className="bg-[#141314] text-[#fcfcfd] dark:border-b dark:border-[var(--tc-border)] dark:bg-[var(--tc-surface)] dark:text-[var(--tc-ink-muted)] px-6 py-2 text-center text-xs font-display">
          <a
            href="https://github.com/shettyadithyar76-prog/TruthCall/releases"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <span className="tc-sharp rounded-full bg-[#fcfcfd] px-2 py-0.5 text-[10px] font-semibold text-[#141314] dark:hidden">
              New
            </span>
            <span>TruthCall v0.1.0 is open-source (AGPL-3.0) — Read release notes →</span>
          </a>
        </div>

        <header className="sticky top-3 z-20 mx-auto w-full max-w-[960px] dark:max-w-[1376px] px-6 pt-3">
          <div className="tc-sharp flex items-center justify-between gap-4 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface-soft)]/95 dark:bg-[var(--tc-surface)]/95 px-5 py-2.5 backdrop-blur font-display">
            <Link href="/" className="flex items-center gap-2.5 text-base font-medium tracking-tight text-[var(--tc-ink)]">
              <span className="tc-sharp inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0e7a5f] dark:bg-[#16161a] dark:border dark:border-[#222325] text-[#fcfcfd]">
                <Shield className="h-4 w-4" />
              </span>
              TruthCall
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--tc-ink-2)]">
              <Link href="/#lookup" className="hover:text-[var(--tc-ink)] transition-colors">
                Lookup
              </Link>
              <Link href="/community" className="hover:text-[var(--tc-ink)] transition-colors">
                Community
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

            <div className="flex items-center gap-2.5 text-sm">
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

        <main className="mx-auto w-full max-w-[960px] dark:max-w-[1376px] flex-1 px-6 py-10">
          {children}
        </main>
      </body>
    </html>
  );
}
