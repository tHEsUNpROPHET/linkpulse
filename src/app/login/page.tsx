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
    <div className="min-h-screen flex flex-col bg-[#F6F4EE] bg-drafting">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md border border-[#141413] bg-white p-6 sm:p-8 shadow-[5px_5px_0px_#141413]">
          <div className="grid grid-cols-2 border border-[#DFDCD2] bg-[#FAF9F5] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition cursor-pointer ${
                mode === "login"
                  ? "bg-[#141413] text-[#F6F4EE]"
                  : "text-[#5D5A52] hover:text-[#141413]"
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
              className={`py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition cursor-pointer ${
                mode === "register"
                  ? "bg-[#141413] text-[#F6F4EE]"
                  : "text-[#5D5A52] hover:text-[#141413]"
              }`}
            >
              Register
            </button>
          </div>

          <h1 className="mt-6 font-display text-3xl leading-tight text-[#141413]">
            {mode === "login" ? "Sign in to LinkPulse" : "Create your workspace"}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5D5A52]">
            {mode === "login"
              ? "Manage short links, custom aliases, and click telemetry."
              : "Set up an account to organize links and track redirect analytics."}
          </p>

          <button
            type="button"
            onClick={handleDemo}
            disabled={loadingDemo}
            className="mt-5 w-full inline-flex items-center justify-between border border-[#141413] bg-[#FAF9F5] px-4 py-3 text-xs font-medium text-[#141413] transition hover:bg-[#EFECE4] disabled:opacity-60 cursor-pointer"
          >
            <span>
              {loadingDemo ? "Opening Demo Workspace..." : "Continue with Pre-seeded Demo Account"}
            </span>
            <ArrowUpRight className="h-4 w-4 text-[#D9441E]" />
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#DFDCD2]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
              or email
            </span>
            <div className="h-px flex-1 bg-[#DFDCD2]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                  className="w-full border border-[#DFDCD2] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A39E93] focus:border-[#141413] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full border border-[#DFDCD2] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A39E93] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "At least 8 characters" : "••••••••"}
                required
                minLength={mode === "register" ? 8 : 1}
                className="w-full border border-[#DFDCD2] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A39E93] focus:border-[#141413] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="border border-[#B4232C]/25 bg-[#FCECED] px-3.5 py-2.5 font-mono text-xs text-[#B4232C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#D9441E] px-4 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-[#BC3614] disabled:opacity-60 cursor-pointer"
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
