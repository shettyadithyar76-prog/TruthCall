import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TruthCall — Open-Source Caller ID & Spam Protection",
  description: "Privacy-first, community-powered caller ID, reverse phone lookup, and spam protection."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="software">
      <body className="min-h-screen flex flex-col antialiased">
        <header className="sticky top-0 z-20 border-b border-[#e3e8ee] bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0d253d]">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0087FF] text-white shadow-xs">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              TruthCall
            </Link>
            <nav className="flex items-center gap-6 text-sm font-medium text-[#425466]">
              <Link href="/" className="hover:text-[#0087FF] transition-colors">
                Lookup
              </Link>
              <Link href="/dashboard" className="hover:text-[#0087FF] transition-colors">
                Dashboard
              </Link>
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

        <footer className="border-t border-[#e3e8ee] bg-white py-5 text-center text-xs text-[#697386]">
          TruthCall • Open-Source (AGPL-3.0) • Zero contact-book scraping
        </footer>
      </body>
    </html>
  );
}
