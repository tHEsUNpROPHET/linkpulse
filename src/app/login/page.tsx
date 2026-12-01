"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    setError(null);
    setLoadingDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not launch demo account.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0F12]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md rounded-xl border border-[#232830] bg-[#13171D] p-6 sm:p-7 shadow-2xl">
          <div className="grid grid-cols-2 rounded-lg border border-[#252B35] bg-[#0D0F12] p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-md py-2 text-xs font-medium transition cursor-pointer ${
                mode === "login"
                  ? "bg-[#1A1F27] text-[#F3F5F8]"
                  : "text-[#6B7280] hover:text-[#949BA8]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-md py-2 text-xs font-medium transition cursor-pointer ${
                mode === "register"
                  ? "bg-[#1A1F27] text-[#F3F5F8]"
                  : "text-[#6B7280] hover:text-[#949BA8]"
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="mt-6 text-lg font-semibold tracking-[-0.02em] text-[#F3F5F8]">
            {mode === "login" ? "Welcome back" : "Create your LinkPulse workspace"}
          </h1>
          <p className="mt-1 text-xs text-[#8B93A1]">
            {mode === "login"
              ? "Sign in to manage short links and view real-time analytics."
              : "Track custom short links, QR codes, and click velocity."}
          </p>

          <button
            type="button"
            onClick={handleDemo}
            disabled={loadingDemo}
            className="mt-5 w-full inline-flex items-center justify-between rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-2.5 text-xs font-medium text-[#2DD4BF] transition hover:bg-[#10B981]/15 disabled:opacity-60 cursor-pointer"
          >
            <span>
              {loadingDemo ? "Loading Demo Workspace..." : "One-Click Demo Account (Pre-seeded Data)"}
            </span>
            <ArrowUpRight className="h-4 w-4" />
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#222831]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
              or email
            </span>
            <div className="h-px flex-1 bg-[#222831]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#949BA8]">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                  className="w-full rounded-lg border border-[#252B35] bg-[#1A1F27] px-3.5 py-2.5 text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981]/60 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#949BA8]">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full rounded-lg border border-[#252B35] bg-[#1A1F27] px-3.5 py-2.5 text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#949BA8]">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "At least 8 characters" : "••••••••"}
                required
                minLength={mode === "register" ? 8 : 1}
                className="w-full rounded-lg border border-[#252B35] bg-[#1A1F27] px-3.5 py-2.5 text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981]/60 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#10B981] to-[#14B8A6] px-4 py-2.5 text-xs font-semibold text-[#041D15] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
