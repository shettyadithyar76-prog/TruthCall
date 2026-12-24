import type { Metadata } from "next";
import { Host_Grotesk } from "next/font/google";
import Link from "next/link";
import { Shield } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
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

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('truthcall_theme');var d=m==='dark';document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="software" className={hostGrotesk.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col overflow-x-hidden antialiased">
        <header className="sticky top-0 z-30 w-full border-b border-[var(--tc-border)] bg-[var(--tc-bg)]/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-6">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2.5 text-base font-semibold tracking-tight text-[var(--tc-ink)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--tc-accent)] text-[var(--tc-accent-ink)]">
                <Shield className="h-4 w-4" />
              </span>
              TruthCall
            </Link>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--tc-ink-2)]">
              <Link href="/#lookup" className="hover:text-[var(--tc-ink)] transition-colors">
                Lookup
              </Link>
              <Link href="/community" className="hover:text-[var(--tc-ink)] transition-colors">
                Community
              </Link>
              <Link href="/#download" className="hover:text-[var(--tc-ink)] transition-colors">
                Download
              </Link>
              <Link href="/#faq" className="hover:text-[var(--tc-ink)] transition-colors">
                FAQ
              </Link>
            </nav>

            <div className="flex shrink-0 items-center gap-3 text-sm">
              <ThemeToggle />
              <HeaderAccount />
            </div>
          </div>
        </header>

        <main className="tc-page-enter mx-auto w-full max-w-5xl flex-1 px-6 py-10">
          <AuthGate>{children}</AuthGate>
        </main>

        <footer className="mt-16 border-t border-[var(--tc-border)] bg-[var(--tc-surface-soft)]/60">
          <div className="mx-auto max-w-5xl px-6 py-10">
            <div className="grid gap-8 sm:grid-cols-3 text-sm">
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--tc-ink)]">Product</p>
                <ul className="space-y-1.5 text-[var(--tc-ink-muted)]">
                  <li>
                    <Link href="/#lookup" className="hover:text-[var(--tc-ink)]">
                      Phone Lookup
                    </Link>
                  </li>
                  <li>
                    <Link href="/community" className="hover:text-[var(--tc-ink)]">
                      Community Directory
                    </Link>
                  </li>
                  <li>
                    <Link href="/#download" className="hover:text-[var(--tc-ink)]">
                      Download APK
                    </Link>
                  </li>
                </ul>
              </div>
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--tc-ink)]">Developers</p>
                <ul className="space-y-1.5 text-[var(--tc-ink-muted)]">
                  <li>
                    <Link href="/dashboard" className="hover:text-[var(--tc-ink)]">
                      Dashboard &amp; API Keys
                    </Link>
                  </li>
                  <li>
                    <a
                      href="https://github.com/shettyadithyar76-prog/TruthCall"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[var(--tc-ink)]"
                    >
                      GitHub Repository
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://github.com/shettyadithyar76-prog/TruthCall/releases"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[var(--tc-ink)]"
                    >
                      Releases
                    </a>
                  </li>
                </ul>
              </div>
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--tc-ink)]">Privacy</p>
                <ul className="space-y-1.5 text-[var(--tc-ink-muted)]">
                  <li>
                    <Link href="/#faq" className="hover:text-[var(--tc-ink)]">
                      Privacy FAQ
                    </Link>
                  </li>
                  <li>
                    <Link href="/#features" className="hover:text-[var(--tc-ink)]">
                      On-Device SMS Filter
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard" className="hover:text-[var(--tc-ink)]">
                      Account &amp; Unlisting
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--tc-border)] pt-6 text-xs text-[var(--tc-ink-muted)]">
              <span>© {new Date().getFullYear()} TruthCall · Open-source under AGPL-3.0</span>
              <span>Built for privacy-first caller ID</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
