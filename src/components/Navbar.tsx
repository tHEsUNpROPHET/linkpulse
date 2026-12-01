"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, LayoutDashboard, LogOut } from "lucide-react";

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
    <header className="sticky top-0 z-40 border-b border-[#232830] bg-[#0D0F12]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981] transition group-hover:border-[#10B981]/60">
              <Activity className="h-3.5 w-3.5" />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#F3F5F8]">
              LinkPulse
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            <Link
              href="/"
              className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                pathname === "/"
                  ? "bg-[#191D24] text-[#F3F5F8]"
                  : "text-[#949BA8] hover:text-[#F3F5F8]"
              }`}
            >
              Overview
            </Link>
            {user && (
              <Link
                href="/dashboard"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                  pathname.startsWith("/dashboard") || pathname.startsWith("/links")
                    ? "bg-[#191D24] text-[#F3F5F8]"
                    : "text-[#949BA8] hover:text-[#F3F5F8]"
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            )}
            <Link
              href="/stats/portfolio-demo"
              className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                pathname.startsWith("/stats")
                  ? "bg-[#191D24] text-[#F3F5F8]"
                  : "text-[#949BA8] hover:text-[#F3F5F8]"
              }`}
            >
              Live Demo Stats
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="sm:hidden rounded-md border border-[#232830] bg-[#14171C] px-2.5 py-1.5 text-xs font-medium text-[#F3F5F8]"
              >
                Dashboard
              </Link>
              <div className="hidden md:flex items-center gap-2 rounded-md border border-[#232830] bg-[#14171C] px-2.5 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                <span className="text-xs text-[#949BA8]">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#232830] bg-[#14171C] px-2.5 py-1.5 text-xs font-medium text-[#949BA8] transition hover:border-[#313844] hover:text-[#F3F5F8] cursor-pointer"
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
                className="inline-flex items-center gap-1 rounded-md border border-[#232830] bg-[#14171C] px-3 py-1.5 text-xs font-medium text-[#F3F5F8] transition hover:border-[#313844] hover:bg-[#191D24] disabled:opacity-60 cursor-pointer"
              >
                {loadingDemo ? "Loading..." : "Try Demo"}
                <ArrowUpRight className="h-3.5 w-3.5 text-[#10B981]" />
              </button>
              <Link
                href="/login"
                className="inline-flex items-center rounded-md bg-[#F3F5F8] px-3 py-1.5 text-xs font-semibold text-[#0D0F12] transition hover:bg-white"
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
