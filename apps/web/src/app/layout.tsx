import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "TruthCall — Open-Source Caller ID & Spam Protection",
  description: "Privacy-first, community-powered caller ID, reverse phone lookup, and spam protection."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
            <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500 text-sm font-bold text-slate-950">
                TC
              </span>
              TruthCall
            </Link>
            <nav className="flex items-center gap-5 text-sm text-slate-300">
              <Link href="/" className="hover:text-white transition-colors">
                Lookup
              </Link>
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Dashboard
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-sky-500 px-3.5 py-1.5 font-medium text-slate-950 hover:bg-sky-400 transition-colors"
              >
                Sign In
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>
      </body>
    </html>
  );
}
