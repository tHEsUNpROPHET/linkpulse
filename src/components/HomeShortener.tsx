"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  QrCode,
  Sparkles,
} from "lucide-react";

import { useOrigin } from "@/lib/use-origin";

interface CreatedLink {
  id: string;
  slug: string;
  original_url: string;
  title: string | null;
  expires_at: string | null;
}

export function HomeShortener() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [expiryPreset, setExpiryPreset] = useState("never");
  const [showOptions, setShowOptions] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedLink | null>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const origin = useOrigin();

  useEffect(() => {
    if (!created || !origin) return;
    QRCode.toDataURL(`${origin}/${created.slug}`, {
      width: 220,
      margin: 2,
      color: { dark: "#09090b", light: "#ffffff" },
    })
      .then(setQrUrl)
      .catch(console.error);
  }, [created, origin]);

  function computeExpiresAt(): string | null {
    const now = Date.now();
    if (expiryPreset === "24h") return new Date(now + 24 * 60 * 60 * 1000).toISOString();
    if (expiryPreset === "7d") return new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();
    if (expiryPreset === "30d") return new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
    return null;
  }

  async function handleShorten(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          slug: customSlug.trim() || undefined,
          expiresAt: computeExpiresAt(),
          isPublicStats: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not shorten this URL.");
        return;
      }
      setCreated(data.link);
      setUrl("");
      setCustomSlug("");
    } catch {
      setError("Network error while shortening URL.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLaunch() {
    setLoadingDemo(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not launch demo workspace.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoadingDemo(false);
    }
  }

  async function handleCopy() {
    if (!created || !origin) return;
    await navigator.clipboard.writeText(`${origin}/${created.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const shortFullUrl = created && origin ? `${origin}/${created.slug}` : "";

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form
        onSubmit={handleShorten}
        className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3 sm:p-4 shadow-2xl shadow-indigo-500/10"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste a long URL (e.g. https://github.com/your-project)"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-3 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              required
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-60 cursor-pointer shrink-0"
          >
            {submitting ? "Shortening..." : "Shorten URL"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            className="text-xs font-medium text-zinc-400 hover:text-indigo-300 transition cursor-pointer"
          >
            {showOptions ? "− Hide custom alias & expiration" : "+ Custom alias & expiration"}
          </button>

          <button
            type="button"
            onClick={handleDemoLaunch}
            disabled={loadingDemo}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 hover:text-indigo-200 transition cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {loadingDemo ? "Opening Demo Dashboard..." : "Try Demo Account (Pre-seeded Analytics)"}
          </button>
        </div>

        {showOptions && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-zinc-800/80 pt-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                Custom Alias (optional)
              </label>
              <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900/90 px-3">
                <span className="font-mono text-xs text-zinc-500">/</span>
                <input
                  type="text"
                  value={customSlug}
                  onChange={(e) => setCustomSlug(e.target.value)}
                  placeholder="my-launch-link"
                  className="w-full bg-transparent py-2 pl-1 font-mono text-xs text-white placeholder:text-zinc-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                Link Expiration
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <select
                  value={expiryPreset}
                  onChange={(e) => setExpiryPreset(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2 pl-8 pr-3 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="never">Never expires</option>
                  <option value="24h">Expires in 24 hours</option>
                  <option value="7d">Expires in 7 days</option>
                  <option value="30d">Expires in 30 days</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}
      </form>

      {/* Instant Result Card */}
      {created && (
        <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-zinc-950/95 p-4 sm:p-5 shadow-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Short link ready — click it to test live analytics
              </div>
              <a
                href={shortFullUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-base font-semibold text-white hover:text-indigo-300 break-all"
              >
                {shortFullUrl}
                <ExternalLink className="h-4 w-4 shrink-0 text-indigo-400" />
              </a>
              <p className="mt-1 truncate text-xs text-zinc-500">→ {created.original_url}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400 cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy Short URL"}
                </button>
                <Link
                  href={`/stats/${created.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-indigo-400" />
                  View Live Stats
                </Link>
              </div>
            </div>

            {qrUrl && (
              <div className="shrink-0 self-start sm:self-center rounded-xl bg-white p-2.5 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="QR Code" className="h-24 w-24" />
                <div className="mt-1 flex items-center justify-center gap-1 text-[10px] font-medium text-zinc-600">
                  <QrCode className="h-3 w-3" />
                  Scan QR
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
