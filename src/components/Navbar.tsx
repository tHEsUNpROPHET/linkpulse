"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Link2, LayoutDashboard, LogOut, Sparkles, LogIn } from "lucide-react";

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
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090b]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20 transition group-hover:scale-105">
              <Link2 className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight text-white">
              Link<span className="text-indigo-400">Pulse</span>
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            <Link
              href="/"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                pathname === "/"
                  ? "bg-zinc-800/90 text-white"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-900"
              }`}
            >
              Shortener
            </Link>
            {user && (
              <Link
                href="/dashboard"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  pathname.startsWith("/dashboard") || pathname.startsWith("/links")
                    ? "bg-zinc-800/90 text-white"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="sm:hidden inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Link>
              <div className="hidden md:flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-xs font-medium text-zinc-300">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white cursor-pointer"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20 hover:text-indigo-200 disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {loadingDemo ? "Loading Demo..." : "Try Demo"}
              </button>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
