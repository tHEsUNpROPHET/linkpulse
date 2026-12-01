"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Globe,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
} from "lucide-react";

interface AppShellProps {
  user?: { id: string; name: string; email: string } | null;
  children: React.ReactNode;
}

export function AppShell({ user = null, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const navItems = [
    ...(user
      ? [
          {
            label: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
            active: pathname === "/dashboard",
          },
        ]
      : []),
    {
      label: "Analytics",
      href: "/stats/portfolio-demo",
      icon: BarChart3,
      active: pathname.startsWith("/links/") || pathname.startsWith("/stats/"),
    },
    {
      label: "Overview",
      href: "/",
      icon: Home,
      active: pathname === "/",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0D0F12] text-[#F3F5F8]">
      {/* Slim Obsidian Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#232830] bg-[#0A0C0F]">
        <div className="flex h-14 items-center gap-2.5 border-b border-[#232830] px-5">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]">
              <Activity className="h-3.5 w-3.5" />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#F3F5F8]">
              LinkPulse
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <div className="px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#636B78]">
            Workspace
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                  item.active
                    ? "bg-[#10B981]/12 text-[#2DD4BF] border border-[#10B981]/20"
                    : "text-[#949BA8] hover:bg-[#14171C] hover:text-[#F3F5F8] border border-transparent"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${item.active ? "text-[#2DD4BF]" : "text-[#636B78]"}`}
                />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-5 px-2.5 pb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#636B78]">
            System
          </div>
          <a
            href="/api/health"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#949BA8] transition hover:bg-[#14171C] hover:text-[#F3F5F8]"
          >
            <span className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-[#636B78]" />
              API Health
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          </a>
        </nav>

        <div className="border-t border-[#232830] p-3.5 space-y-3">
          {user ? (
            <div className="rounded-lg border border-[#232830] bg-[#14171C] p-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#10B981]/15 font-mono text-xs font-semibold text-[#10B981]">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-[#F3F5F8]">{user.name}</div>
                  <div className="truncate font-mono text-[10px] text-[#636B78]">{user.email}</div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#232830] bg-[#0D0F12] py-1.5 text-[11px] font-medium text-[#949BA8] transition hover:border-[#313844] hover:text-[#F3F5F8] cursor-pointer"
              >
                <LogOut className="h-3 w-3" />
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F3F5F8] py-2 text-xs font-semibold text-[#0D0F12] transition hover:bg-white"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign in
            </Link>
          )}

          <div className="px-1 text-[11px] text-[#636B78]">
            Built by <span className="text-[#949BA8]">Wojciech Kozłowski</span>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#232830] bg-[#0A0C0F]/90 px-4 backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]">
            <Activity className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold text-[#F3F5F8]">LinkPulse</span>
        </Link>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-md border border-[#232830] bg-[#14171C] px-2.5 py-1.5 text-xs font-medium text-[#F3F5F8]"
              >
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-md border border-[#232830] bg-[#14171C] p-1.5 text-[#949BA8]"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-md bg-[#F3F5F8] px-3 py-1.5 text-xs font-semibold text-[#0D0F12]"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
