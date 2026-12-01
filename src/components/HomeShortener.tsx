"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  SlidersHorizontal,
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
  const origin = useOrigin();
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
      width: 220,
      margin: 2,
      color: { dark: "#141413", light: "#FFFFFF" },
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
        className="border border-[#141413] bg-white shadow-[4px_4px_0px_#141413]"
      >
        <div className="flex flex-col sm:flex-row">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/your-long-destination-url"
            className="flex-1 bg-transparent px-4 py-4 font-mono text-xs sm:text-[13px] text-[#141413] placeholder:text-[#8A867C] focus:outline-none"
            required
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 border-t sm:border-t-0 sm:border-l border-[#141413] bg-[#D9441E] px-6 py-4 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-[#BC3614] disabled:opacity-60 cursor-pointer shrink-0"
          >
            {submitting ? "Creating..." : "Shorten"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Utility strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DFDCD2] bg-[#FAF9F5] px-4 py-2.5">
          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#5D5A52] transition hover:text-[#141413] cursor-pointer"
          >
            <SlidersHorizontal className="h-3 w-3" />
            {showOptions ? "Hide options" : "Custom alias & expiry"}
          </button>

          <button
            type="button"
            onClick={handleDemoLaunch}
            disabled={loadingDemo}
            className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#141413] underline decoration-[#DFDCD2] underline-offset-4 transition hover:decoration-[#D9441E] cursor-pointer disabled:opacity-60"
          >
            {loadingDemo ? "Opening demo..." : "Explore pre-seeded demo workspace"}
            <ArrowUpRight className="h-3 w-3 text-[#D9441E]" />
          </button>
        </div>

        {showOptions && (
          <div className="grid grid-cols-1 gap-4 border-t border-[#DFDCD2] bg-white p-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A867C]">
                Custom Alias (optional)
              </label>
              <div className="flex items-center border border-[#DFDCD2] bg-[#FAF9F5] px-3 focus-within:border-[#141413]">
                <span className="font-mono text-xs text-[#8A867C]">/</span>
                <input
                  type="text"
                  value={customSlug}
                  onChange={(e) => setCustomSlug(e.target.value)}
                  placeholder="product-brief"
                  className="w-full bg-transparent py-2 pl-1 font-mono text-xs text-[#141413] placeholder:text-[#A39E93] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A867C]">
                Link Expiration
              </label>
              <select
                value={expiryPreset}
                onChange={(e) => setExpiryPreset(e.target.value)}
                className="w-full border border-[#DFDCD2] bg-[#FAF9F5] px-3 py-2 font-mono text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
              >
                <option value="never">No expiration</option>
                <option value="24h">Expires in 24 hours</option>
                <option value="7d">Expires in 7 days</option>
                <option value="30d">Expires in 30 days</option>
              </select>
            </div>
          </div>
        )}

        {error && (
          <div className="border-t border-[#B4232C]/20 bg-[#FCECED] px-4 py-2.5 font-mono text-xs text-[#B4232C]">
            {error}
          </div>
        )}
      </form>

      {/* Created Ticket Result */}
      {created && (
        <div className="mt-5 border border-[#141413] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#146C4B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#146C4B]" />
                Active · Ready to redirect
              </div>
              <a
                href={shortFullUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm sm:text-base font-semibold text-[#141413] hover:text-[#D9441E] break-all"
              >
                {shortFullUrl}
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#D9441E]" />
              </a>
              <p className="mt-1 truncate font-mono text-[11px] text-[#8A867C]">
                → {created.original_url}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-[#F6F4EE] transition hover:bg-[#2E2D2A] cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#5AD19E]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy URL"}
                </button>
                <Link
                  href={`/stats/${created.slug}`}
                  className="inline-flex items-center gap-1.5 rounded border border-[#DFDCD2] bg-[#FAF9F5] px-3.5 py-1.5 text-xs font-medium text-[#141413] transition hover:border-[#141413]"
                >
                  Open live analytics
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#D9441E]" />
                </Link>
              </div>
            </div>

            {qrUrl && (
              <div className="shrink-0 self-start sm:self-center border border-[#DFDCD2] bg-white p-2 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="QR Code" className="h-24 w-24" />
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#8A867C]">
                  QR · PNG
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
