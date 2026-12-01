"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, LogOut } from "lucide-react";

export interface NavUser {
  id: string;
  email: string;
  name: string;
}

export function Navbar({ initialUser = null }: { initialUser?: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(initialUser);
  const [loadingDemo, setLoadingDemo] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) setUser(data.user ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleDemoLogin() {
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setLoadingDemo(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFDCD2] bg-[#F6F4EE]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 bg-[#D9441E] transition-transform duration-200 group-hover:rotate-45" />
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#141413]">
              LinkPulse
            </span>
            <span className="hidden md:inline-block border-l border-[#DFDCD2] pl-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
              Telemetry
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6">
            <Link
              href="/"
              className={`relative py-5 text-[13px] font-medium transition ${
                pathname === "/"
                  ? "text-[#141413]"
                  : "text-[#5D5A52] hover:text-[#141413]"
              }`}
            >
              Shortener
              {pathname === "/" && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#141413]" />
              )}
            </Link>
            {user && (
              <Link
                href="/dashboard"
                className={`relative py-5 text-[13px] font-medium transition ${
                  pathname.startsWith("/dashboard") || pathname.startsWith("/links")
                    ? "text-[#141413]"
                    : "text-[#5D5A52] hover:text-[#141413]"
                }`}
              >
                Dashboard
                {(pathname.startsWith("/dashboard") || pathname.startsWith("/links")) && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#141413]" />
                )}
              </Link>
            )}
            <Link
              href="/stats/portfolio-demo"
              className={`relative py-5 text-[13px] font-medium transition ${
                pathname.startsWith("/stats")
                  ? "text-[#141413]"
                  : "text-[#5D5A52] hover:text-[#141413]"
              }`}
            >
              Live Specimen
              {pathname.startsWith("/stats") && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#141413]" />
              )}
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="sm:hidden rounded border border-[#DFDCD2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413]"
              >
                Dashboard
              </Link>
              <div className="hidden md:flex items-center gap-2 border-r border-[#DFDCD2] pr-3">
                <span className="h-1.5 w-1.5 rounded-full bg-[#146C4B]" />
                <span className="font-mono text-[11px] text-[#5D5A52]">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded border border-[#DFDCD2] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] transition hover:border-[#141413] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleDemoLogin}
                disabled={loadingDemo}
                className="inline-flex items-center gap-1 rounded border border-[#141413]/25 bg-white px-3 py-1.5 text-xs font-medium text-[#141413] transition hover:border-[#141413] hover:bg-[#EFECE4] disabled:opacity-60 cursor-pointer"
              >
                {loadingDemo ? "Opening..." : "Try Demo"}
                <ArrowUpRight className="h-3.5 w-3.5 text-[#D9441E]" />
              </button>
              <Link
                href="/login"
                className="inline-flex items-center rounded bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-[#F6F4EE] transition hover:bg-[#2E2D2A]"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
