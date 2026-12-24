"use client";

import { useEffect, useState } from "react";
import type React from "react";
import { usePathname, useRouter } from "next/navigation";
import { getStoredToken } from "@/lib/api";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "allowed" | "redirecting">("checking");

  useEffect(() => {
    function checkAuth() {
      const isLogin = pathname === "/login";
      const token = getStoredToken();
      if (isLogin || token) {
        setStatus("allowed");
      } else {
        setStatus("redirecting");
        router.replace("/login");
      }
    }

    checkAuth();
    window.addEventListener("truthcall-auth-changed", checkAuth);
    window.addEventListener("storage", checkAuth);
    return () => {
      window.removeEventListener("truthcall-auth-changed", checkAuth);
      window.removeEventListener("storage", checkAuth);
    };
  }, [pathname, router]);

  if (pathname !== "/login" && status !== "allowed") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-[var(--tc-ink-muted)]">Redirecting to sign in…</p>
      </div>
    );
  }

  return <>{children}</>;
}
