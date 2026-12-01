"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  Clock,
  Copy,
  SlidersHorizontal,
} from "lucide-react";
import { useShortOrigin } from "@/lib/use-origin";

interface CreatedLink {
  id: string;
  slug: string;
  original_url: string;
  title: string | null;
  expires_at: string | null;
}

export function HomeShortener() {
  const router = useRouter();
  const origin = useShortOrigin();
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

  useEffect(() => {
    if (!created || !origin) return;
    QRCode.toDataURL(`${origin}/${created.slug}`, {
      width: 240,
      margin: 3,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#FFFFFF" },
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
        setError(data.error || "Could not open demo workspace.");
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
    <div className="w-full">
      <form
        onSubmit={handleShorten}
        className="rounded-xl border border-[#232830] bg-[#13171D] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter long URL to shorten..."
            required
            className="flex-1 rounded-lg border border-[#252B35] bg-[#1A1F27] px-3.5 py-2.5 text-xs sm:text-sm text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981]/60 focus:outline-none"
          />
          <input
            type="text"
            value={customSlug}
            onChange={(e) => setCustomSlug(e.target.value)}
            placeholder="Custom Alias (Optional)"
            className="rounded-lg border border-[#252B35] bg-[#1A1F27] px-3.5 py-2.5 font-mono text-xs text-[#F3F5F8] placeholder:text-[#6B7280] md:w-52 focus:border-[#10B981]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-[#10B981] to-[#14B8A6] px-5 py-2.5 text-xs font-semibold text-[#041D15] transition hover:brightness-110 disabled:opacity-60 cursor-pointer shrink-0"
          >
            {submitting ? "Shortening..." : "Shorten Link"}
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7C8594] transition hover:text-[#F3F5F8] cursor-pointer"
          >
            <SlidersHorizontal className="h-3 w-3" />
            {showOptions ? "Hide expiration options" : "Set link expiration"}
          </button>

          <button
            type="button"
            onClick={handleDemoLaunch}
            disabled={loadingDemo}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2DD4BF] transition hover:text-[#5EEAD4] disabled:opacity-60 cursor-pointer"
          >
            {loadingDemo ? "Opening Demo Dashboard..." : "Launch Demo Dashboard (Pre-seeded Analytics)"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {showOptions && (
          <div className="mt-3 border-t border-[#222831] pt-3 px-1">
            <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#8B93A1]">
              <Clock className="h-3 w-3 text-[#38BDF8]" />
              Link Expiration
            </label>
            <select
              value={expiryPreset}
              onChange={(e) => setExpiryPreset(e.target.value)}
              className="w-full sm:w-56 rounded-lg border border-[#252B35] bg-[#1A1F27] px-3 py-2 text-xs text-[#F3F5F8] focus:border-[#10B981]/60 focus:outline-none"
            >
              <option value="never">Never expires</option>
              <option value="24h">Expires in 24 hours</option>
              <option value="7d">Expires in 7 days</option>
              <option value="30d">Expires in 30 days</option>
            </select>
          </div>
        )}

        {error && (
          <div className="mt-2.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}
      </form>

      {created && (
        <div className="mt-4 rounded-xl border border-[#10B981]/30 bg-[#13171D] p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] font-medium text-[#10B981]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                Short link active — open it to record live analytics
              </div>
              <a
                href={shortFullUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm sm:text-base font-semibold text-[#F3F5F8] hover:text-[#2DD4BF] break-all"
              >
                {shortFullUrl}
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#10B981]" />
              </a>
              <p className="mt-1 truncate font-mono text-[11px] text-[#6B7280]">
                → {created.original_url}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#041D15] transition hover:bg-[#34D399] cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy Short URL"}
                </button>
                <Link
                  href={`/stats/${created.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#252B35] bg-[#1A1F27] px-3 py-1.5 text-xs font-medium text-[#F3F5F8] transition hover:border-[#343C4A]"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-[#38BDF8]" />
                  View Live Analytics
                </Link>
              </div>
            </div>

            {qrUrl && (
              <div className="shrink-0 self-start sm:self-center rounded-xl bg-white p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="QR Code" className="h-24 w-24" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
