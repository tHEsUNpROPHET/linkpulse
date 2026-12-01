"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Download,
  Globe,
  Pause,
  Pencil,
  Play,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { DbLink } from "@/lib/db";
import { useShortOrigin } from "@/lib/use-origin";
import { QrCodeModal } from "./QrCodeModal";

interface DashboardSummary {
  totalLinks: number;
  totalClicks: number;
  activeLinks: number;
  clicksToday: number;
  topCountry: string;
  topLink: DbLink | null;
}

interface TimelinePoint {
  date: string;
  label: string;
  clicks: number;
}

export function DashboardClient({ userName }: { userName: string }) {
  const origin = useShortOrigin();
  const [now] = useState(() => Date.now());
  const [links, setLinks] = useState<DbLink[]>([]);
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({
    totalLinks: 0,
    totalClicks: 0,
    activeLinks: 0,
    clicksToday: 0,
    topCountry: "—",
    topLink: null,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused" | "expired">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Top Command-Style Inline Shortener
  const [quickUrl, setQuickUrl] = useState("");
  const [quickSlug, setQuickSlug] = useState("");
  const [quickCreating, setQuickCreating] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Featured QR Preview Card
  const [selectedQrId, setSelectedQrId] = useState<string>("");
  const [inlineQrUrl, setInlineQrUrl] = useState<string>("");
  const [copiedInlineQr, setCopiedInlineQr] = useState(false);

  // Advanced Create / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingLink, setEditingLink] = useState<DbLink | null>(null);
  const [formUrl, setFormUrl] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formExpiry, setFormExpiry] = useState("");
  const [formPublicStats, setFormPublicStats] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [qrModalLink, setQrModalLink] = useState<DbLink | null>(null);

  const fetchLinks = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    else setRefreshing(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await fetch(`/api/links?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLinks(data.links);
        setSummary(data.summary);
        setTimeline(data.timeline ?? []);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLinks(false);
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchLinks]);

  const activeQrLink =
    links.find((l) => l.id === selectedQrId) ?? summary.topLink ?? links[0] ?? null;

  useEffect(() => {
    if (!origin || !activeQrLink) return;
    QRCode.toDataURL(`${origin}/${activeQrLink.slug}`, {
      width: 320,
      margin: 3,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#FFFFFF" },
    })
      .then(setInlineQrUrl)
      .catch(console.error);
  }, [origin, activeQrLink]);

  async function handleQuickCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!quickUrl.trim()) return;
    setQuickError(null);
    setQuickCreating(true);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: quickUrl,
          slug: quickSlug.trim() || undefined,
          isPublicStats: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuickError(data.error || "Could not shorten link.");
        return;
      }
      setQuickUrl("");
      setQuickSlug("");
      setSelectedQrId(data.link.id);
      await fetchLinks();
    } finally {
      setQuickCreating(false);
    }
  }

  function openCreateModal() {
    setEditingLink(null);
    setFormUrl("");
    setFormTitle("");
    setFormSlug("");
    setFormExpiry("");
    setFormPublicStats(true);
    setFormError(null);
    setShowModal(true);
  }

  function openEditModal(link: DbLink) {
    setEditingLink(link);
    setFormUrl(link.original_url);
    setFormTitle(link.title || "");
    setFormSlug(link.slug);
    setFormExpiry(link.expires_at ? new Date(link.expires_at).toISOString().slice(0, 16) : "");
    setFormPublicStats(link.is_public_stats);
    setFormError(null);
    setShowModal(true);
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (editingLink) {
        const res = await fetch(`/api/links/${editingLink.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: formUrl,
            title: formTitle,
            expiresAt: formExpiry ? new Date(formExpiry).toISOString() : null,
            isPublicStats: formPublicStats,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || "Could not update link.");
          return;
        }
      } else {
        const res = await fetch("/api/links", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: formUrl,
            title: formTitle || undefined,
            slug: formSlug.trim() || undefined,
            expiresAt: formExpiry ? new Date(formExpiry).toISOString() : null,
            isPublicStats: formPublicStats,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || "Could not create link.");
          return;
        }
        setSelectedQrId(data.link.id);
      }

      setShowModal(false);
      await fetchLinks();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(link: DbLink) {
    const res = await fetch(`/api/links/${link.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !link.is_active }),
    });
    if (res.ok) await fetchLinks();
  }

  async function handleDelete(link: DbLink) {
    const confirmed = window.confirm(
      `Delete "/${link.slug}" and all of its click analytics permanently?`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/links/${link.id}`, { method: "DELETE" });
    if (res.ok) await fetchLinks();
  }

  async function handleCopy(link: DbLink) {
    const shortUrl = origin ? `${origin}/${link.slug}` : `/${link.slug}`;
    await navigator.clipboard.writeText(shortUrl);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  async function handleCopyInlineQr() {
    if (!activeQrLink) return;
    const shortUrl = origin ? `${origin}/${activeQrLink.slug}` : `/${activeQrLink.slug}`;
    await navigator.clipboard.writeText(shortUrl);
    setCopiedInlineQr(true);
    setTimeout(() => setCopiedInlineQr(false), 1600);
  }

  function handleDownloadInlineQr() {
    if (!inlineQrUrl || !activeQrLink) return;
    const a = document.createElement("a");
    a.href = inlineQrUrl;
    a.download = `linkpulse-${activeQrLink.slug}-qr.png`;
    a.click();
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-7 space-y-4">
      {/* Top Command-Style Shortener Bar (matches Obsidian Pro mockup) */}
      <form
        onSubmit={handleQuickCreate}
        className="rounded-xl border border-[#232830] bg-[#13171D] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <input
            type="text"
            value={quickUrl}
            onChange={(e) => setQuickUrl(e.target.value)}
            placeholder="Enter long URL to shorten..."
            required
            className="flex-1 rounded-lg border border-[#252B35] bg-[#1A1F27] px-3.5 py-2.5 text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981]/60 focus:outline-none"
          />
          <input
            type="text"
            value={quickSlug}
            onChange={(e) => setQuickSlug(e.target.value)}
            placeholder="Custom Alias (Optional)"
            className="rounded-lg border border-[#252B35] bg-[#1A1F27] px-3.5 py-2.5 font-mono text-xs text-[#F3F5F8] placeholder:text-[#6B7280] md:w-52 focus:border-[#10B981]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={quickCreating}
            className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-[#10B981] to-[#14B8A6] px-5 py-2.5 text-xs font-semibold text-[#041D15] transition hover:brightness-110 disabled:opacity-60 cursor-pointer shrink-0"
          >
            {quickCreating ? "Shortening..." : "Shorten Link"}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            title="More options (title, expiry, privacy)"
            className="inline-flex items-center justify-center rounded-lg border border-[#252B35] bg-[#1A1F27] px-3 py-2.5 text-xs text-[#949BA8] transition hover:border-[#343C4A] hover:text-[#F3F5F8] cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        {quickError && (
          <div className="mt-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {quickError}
          </div>
        )}
      </form>

      {/* Single Unified Horizontal 4-Metric KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-xl border border-[#232830] bg-[#13171D] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
        <div className="p-4 sm:px-5">
          <div className="text-[11px] font-medium text-[#8B93A1]">Total Clicks</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[#F3F5F8]">
              {summary.totalClicks.toLocaleString()}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#10B981]" />
          </div>
        </div>

        <div className="border-l border-[#222831] p-4 sm:px-5">
          <div className="text-[11px] font-medium text-[#8B93A1]">Active Links</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[#F3F5F8]">
              {summary.activeLinks.toLocaleString()}
            </span>
            <span className="font-mono text-[11px] text-[#636B78]">/ {summary.totalLinks}</span>
          </div>
        </div>

        <div className="border-t border-[#222831] lg:border-t-0 lg:border-l p-4 sm:px-5">
          <div className="text-[11px] font-medium text-[#8B93A1]">Top Country</div>
          <div className="mt-1.5 flex items-center gap-2">
            <Globe className="h-4 w-4 shrink-0 text-[#38BDF8]" />
            <span className="truncate text-xl font-semibold tracking-[-0.02em] text-[#F3F5F8]">
              {summary.topCountry}
            </span>
          </div>
        </div>

        <div
          className="relative border-t border-l border-[#222831] lg:border-t-0 p-4 sm:px-5"
          style={{
            background:
              "radial-gradient(circle at 80% 45%, rgba(56, 189, 248, 0.14), rgba(16, 185, 129, 0.04) 55%, transparent 80%)",
          }}
        >
          <div className="text-[11px] font-medium text-[#8B93A1]">Today&apos;s Clicks</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[#F3F5F8]">
              {summary.clicksToday.toLocaleString()}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#38BDF8]" />
          </div>
        </div>
      </div>

      {/* Bento Row: 14-Day Click Velocity Area Chart + QR Code Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-[#232830] bg-[#13171D] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F3F5F8]">14-day click velocity</h2>
              <p className="text-[11px] text-[#6B7280]">{userName} · live PostgreSQL telemetry</p>
            </div>
            <span className="rounded-md border border-[#252B35] bg-[#1A1F27] px-2.5 py-1 font-mono text-[11px] text-[#949BA8]">
              Last 14 Days
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 18, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="obsidianArea" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.38} />
                    <stop offset="55%" stopColor="#38BDF8" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#0D0F12" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="obsidianLine" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="60%" stopColor="#2DD4BF" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F252E" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  tickLine={false}
                  axisLine={false}
                  padding={{ left: 6, right: 14 }}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1E242E",
                    borderColor: "#313844",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontFamily: "var(--font-mono)",
                    color: "#F3F5F8",
                    boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  name="Clicks"
                  stroke="url(#obsidianLine)"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#obsidianArea)"
                  activeDot={{ r: 5, fill: "#38BDF8", stroke: "#0D0F12", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* QR Code Card */}
        <div className="rounded-xl border border-[#232830] bg-[#13171D] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#F3F5F8]">QR code</h2>
              {links.length > 0 && activeQrLink && (
                <select
                  value={activeQrLink.id}
                  onChange={(e) => setSelectedQrId(e.target.value)}
                  className="max-w-[140px] truncate rounded-md border border-[#252B35] bg-[#1A1F27] px-2 py-1 font-mono text-[11px] text-[#949BA8] focus:border-[#10B981]/60 focus:outline-none"
                >
                  {links.map((l) => (
                    <option key={l.id} value={l.id}>
                      /{l.slug}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activeQrLink ? (
              <div className="mt-5 flex flex-col items-center">
                <div className="rounded-xl bg-white p-3 shadow-md">
                  {inlineQrUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={inlineQrUrl} alt="QR Code" className="h-36 w-36" />
                  ) : (
                    <div className="h-36 w-36 animate-pulse rounded bg-zinc-200" />
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-12 text-center text-xs text-[#6B7280]">
                Shorten a URL to generate a QR code.
              </p>
            )}
          </div>

          {activeQrLink && (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                onClick={handleDownloadInlineQr}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#252B35] bg-[#1A1F27] py-2 text-xs font-medium text-[#F3F5F8] transition hover:border-[#343C4A] hover:bg-[#212732] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#949BA8]" />
                Download
              </button>
              <button
                onClick={handleCopyInlineQr}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#252B35] bg-[#1A1F27] py-2 text-xs font-medium text-[#F3F5F8] transition hover:border-[#343C4A] hover:bg-[#212732] cursor-pointer"
              >
                {copiedInlineQr ? (
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#949BA8]" />
                )}
                {copiedInlineQr ? "Copied" : "Copy Link"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Shortened Links Table */}
      <div className="rounded-xl border border-[#232830] bg-[#13171D] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
        <div className="flex flex-col gap-3 border-b border-[#222831] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-[#F3F5F8]">Shortened Links</h2>
            <span className="rounded-md bg-[#1A1F27] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#8B93A1]">
              {links.length}
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search links..."
                className="w-full sm:w-48 rounded-lg border border-[#252B35] bg-[#1A1F27] py-1.5 pl-8 pr-3 text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981]/60 focus:outline-none"
              />
            </div>

            <div className="inline-flex rounded-lg border border-[#252B35] bg-[#0D0F12] p-0.5">
              {(["all", "active", "paused", "expired"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition cursor-pointer ${
                    statusFilter === tab
                      ? "bg-[#1A1F27] text-[#F3F5F8]"
                      : "text-[#6B7280] hover:text-[#949BA8]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-[#1E242D]">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 animate-pulse bg-[#1A1F27]/40" />
            ))}
          </div>
        ) : links.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#F3F5F8]">No links found</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Paste a URL in the bar above or clear your active filter.
            </p>
          </div>
        ) : (
          <div className={`overflow-x-auto transition-opacity duration-150 ${refreshing ? "opacity-65" : "opacity-100"}`}>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#222831] bg-[#10141A] text-[11px] font-medium text-[#7C8594]">
                  <th className="py-2.5 pl-5 pr-3 font-medium">Short Link</th>
                  <th className="py-2.5 px-3 font-medium">Original URL</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium text-right">Clicks</th>
                  <th className="py-2.5 px-3 font-medium">Created</th>
                  <th className="py-2.5 pl-3 pr-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D222B] text-xs">
                {links.map((link) => {
                  const isExpired = Boolean(
                    link.expires_at && new Date(link.expires_at).getTime() <= now
                  );
                  const shortUrl = origin ? `${origin}/${link.slug}` : `/${link.slug}`;

                  const status = !link.is_active
                    ? { text: "Paused", dot: "bg-amber-400", cls: "text-amber-300" }
                    : isExpired
                      ? { text: "Expired", dot: "bg-rose-400", cls: "text-rose-300" }
                      : { text: "Active", dot: "bg-[#10B981]", cls: "text-[#949BA8]" };

                  return (
                    <tr key={link.id} className="transition hover:bg-[#191E26]">
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <a
                            href={shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-xs font-medium text-[#2DD4BF] hover:underline"
                          >
                            /{link.slug}
                          </a>
                          <button
                            onClick={() => handleCopy(link)}
                            className="rounded p-1 text-[#6B7280] transition hover:bg-[#232830] hover:text-[#F3F5F8] cursor-pointer"
                            title="Copy short link"
                          >
                            {copiedId === link.id ? (
                              <Check className="h-3 w-3 text-[#10B981]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        {link.title && (
                          <div className="mt-0.5 max-w-[200px] truncate text-[11px] text-[#6B7280]">
                            {link.title}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="block max-w-[240px] truncate font-mono text-[11px] text-[#949BA8]">
                          {link.original_url}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] ${status.cls}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                          {status.text}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <Link
                          href={`/links/${link.id}`}
                          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs font-semibold tabular-nums text-[#F3F5F8] transition hover:bg-[#232830] hover:text-[#2DD4BF]"
                          title="Inspect link analytics"
                        >
                          {link.click_count.toLocaleString()}
                          <BarChart3 className="h-3 w-3 text-[#10B981]" />
                        </Link>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap font-mono text-[11px] tabular-nums text-[#7C8594]">
                        {new Date(link.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setQrModalLink(link)}
                            className="rounded-md p-1.5 text-[#7C8594] transition hover:bg-[#232830] hover:text-[#F3F5F8] cursor-pointer"
                            title="QR Code"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleActive(link)}
                            disabled={isExpired && link.is_active}
                            className="rounded-md p-1.5 text-[#7C8594] transition hover:bg-[#232830] hover:text-[#F3F5F8] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            title={
                              isExpired && link.is_active
                                ? "Link expired — edit expiration date to reactivate"
                                : link.is_active
                                  ? "Pause link"
                                  : "Resume link"
                            }
                          >
                            {link.is_active ? (
                              <Pause className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => openEditModal(link)}
                            className="rounded-md p-1.5 text-[#7C8594] transition hover:bg-[#232830] hover:text-[#F3F5F8] cursor-pointer"
                            title="Edit link"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(link)}
                            className="rounded-md p-1.5 text-[#7C8594] transition hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                            title="Delete link"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Advanced Create / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[#232830] bg-[#14171C] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#232830] pb-4">
              <h2 className="text-sm font-semibold text-[#F3F5F8]">
                {editingLink ? `Edit /${editingLink.slug}` : "Create Short Link"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-md p-1 text-[#949BA8] hover:bg-[#191D24] hover:text-[#F3F5F8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#949BA8]">
                  Destination URL *
                </label>
                <input
                  type="text"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://example.com/your-long-url"
                  required
                  className="w-full rounded-lg border border-[#252B35] bg-[#0D0F12] px-3 py-2 text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div className={editingLink ? "grid grid-cols-1 gap-4" : "grid grid-cols-1 gap-4 sm:grid-cols-2"}>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#949BA8]">
                    Label / Title
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Release Notes"
                    className="w-full rounded-lg border border-[#252B35] bg-[#0D0F12] px-3 py-2 text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981] focus:outline-none"
                  />
                </div>

                {!editingLink && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#949BA8]">
                      Custom Alias
                    </label>
                    <input
                      type="text"
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder="auto-generated"
                      className="w-full rounded-lg border border-[#252B35] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#F3F5F8] placeholder:text-[#6B7280] focus:border-[#10B981] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#949BA8]">
                  Expiration Date &amp; Time (optional)
                </label>
                <input
                  type="datetime-local"
                  value={formExpiry}
                  onChange={(e) => setFormExpiry(e.target.value)}
                  className="w-full rounded-lg border border-[#252B35] bg-[#0D0F12] px-3 py-2 font-mono text-xs text-[#F3F5F8] focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-between rounded-lg border border-[#252B35] bg-[#0D0F12] px-3.5 py-2.5 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-[#F3F5F8]">Public Analytics Page</div>
                  <div className="text-[11px] text-[#6B7280]">
                    Allow read-only stats access at /stats/alias
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={formPublicStats}
                  onChange={(e) => setFormPublicStats(e.target.checked)}
                  className="h-4 w-4 accent-[#10B981] cursor-pointer"
                />
              </label>

              {formError && (
                <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-[#232830] pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-[#252B35] bg-[#0D0F12] px-3.5 py-2 text-xs font-medium text-[#949BA8] hover:text-[#F3F5F8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-gradient-to-r from-[#10B981] to-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#041D15] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : editingLink ? "Save Changes" : "Create Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {qrModalLink && (
        <QrCodeModal
          open={Boolean(qrModalLink)}
          onClose={() => setQrModalLink(null)}
          shortUrl={origin ? `${origin}/${qrModalLink.slug}` : `/${qrModalLink.slug}`}
          slug={qrModalLink.slug}
          title={qrModalLink.title}
        />
      )}
    </div>
  );
}
