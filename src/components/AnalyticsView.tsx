"use client";

import { useEffect, useState } from "react";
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
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Laptop,
  MousePointerClick,
  RefreshCw,
  Share2,
  TrendingUp,
} from "lucide-react";
import type { AnalyticsBucket, LinkAnalyticsPayload } from "@/lib/analytics";
import { useOrigin } from "@/lib/use-origin";

interface AnalyticsViewProps {
  data: LinkAnalyticsPayload;
  mode: "owner" | "public";
  onRefresh?: () => void;
  refreshing?: boolean;
  onTogglePublicStats?: (nextVal: boolean) => void;
}

export function AnalyticsView({
  data,
  mode,
  onRefresh,
  refreshing = false,
  onTogglePublicStats,
}: AnalyticsViewProps) {
  const origin = useOrigin();
  const [now] = useState(() => Date.now());
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedShort, setCopiedShort] = useState(false);
  const [copiedStats, setCopiedStats] = useState(false);

  const shortUrl = origin ? `${origin}/${data.link.slug}` : `/${data.link.slug}`;
  const publicStatsUrl = origin ? `${origin}/stats/${data.link.slug}` : `/stats/${data.link.slug}`;

  useEffect(() => {
    if (!origin) return;
    QRCode.toDataURL(`${origin}/${data.link.slug}`, {
      width: 320,
      margin: 2,
      color: { dark: "#09090b", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [origin, data.link.slug]);

  async function copyText(text: string, which: "short" | "stats") {
    await navigator.clipboard.writeText(text);
    if (which === "short") {
      setCopiedShort(true);
      setTimeout(() => setCopiedShort(false), 1800);
    } else {
      setCopiedStats(true);
      setTimeout(() => setCopiedStats(false), 1800);
    }
  }

  function downloadQr() {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `linkpulse-${data.link.slug}-qr.png`;
    a.click();
  }

  const isExpired = Boolean(
    data.link.expires_at && new Date(data.link.expires_at).getTime() <= now
  );

  const statusBadge = !data.link.is_active
    ? { label: "Paused", cls: "border-amber-500/30 bg-amber-500/10 text-amber-300" }
    : isExpired
      ? { label: "Expired", cls: "border-rose-500/30 bg-rose-500/10 text-rose-300" }
      : { label: "Active", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {mode === "owner" ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
              <Globe className="h-3 w-3" />
              Public Live Stats
            </span>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {data.link.title || `/${data.link.slug}`}
            </h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <a
              href={shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-indigo-400 hover:text-indigo-300"
            >
              {shortUrl}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <span className="text-zinc-600">→</span>
            <a
              href={data.link.original_url}
              target="_blank"
              rel="noopener noreferrer"
              className="max-w-md truncate text-zinc-400 hover:text-zinc-200"
            >
              {data.link.original_url}
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => copyText(shortUrl, "short")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:text-white cursor-pointer"
          >
            {copiedShort ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedShort ? "Copied Link" : "Copy Short Link"}
          </button>

          {data.link.is_public_stats && (
            <button
              onClick={() => copyText(publicStatsUrl, "stats")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:text-white cursor-pointer"
            >
              {copiedStats ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedStats ? "Stats URL Copied" : "Share Stats"}
            </button>
          )}

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Clicks"
          value={data.totalClicks.toLocaleString()}
          icon={<MousePointerClick className="h-4 w-4 text-indigo-400" />}
          sub="All-time redirects"
        />
        <KpiCard
          label="Last 24 Hours"
          value={data.clicksLast24h.toLocaleString()}
          icon={<Clock className="h-4 w-4 text-emerald-400" />}
          sub="Live rolling window"
        />
        <KpiCard
          label="Last 7 Days"
          value={data.clicksLast7d.toLocaleString()}
          icon={<TrendingUp className="h-4 w-4 text-violet-400" />}
          sub="Weekly momentum"
        />
        <KpiCard
          label="Top Referrer"
          value={data.referrers[0]?.name || "Direct"}
          icon={<Globe className="h-4 w-4 text-sky-400" />}
          sub={
            data.referrers[0]
              ? `${data.referrers[0].count} clicks (${data.referrers[0].percentage}%)`
              : "No clicks logged yet"
          }
        />
      </div>

      {/* Chart + QR Panel */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Clicks Over Time</h2>
              <p className="text-xs text-zinc-400">Daily redirect volume over the last 14 days (UTC)</p>
            </div>
            <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-xs text-zinc-300">
              14D
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.timeline} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="clicksGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#a1a1aa", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#a1a1aa", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09090b",
                    borderColor: "#27272a",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f4f4f5",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  name="Clicks"
                  stroke="#818cf8"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#clicksGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* QR + Settings Card */}
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">QR Code & Sharing</h2>
            <p className="mt-0.5 text-xs text-zinc-400">Scan or download for print & slides</p>

            <div className="mt-4 flex justify-center">
              <div className="rounded-xl bg-white p-3">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrDataUrl} alt="QR Code" className="h-36 w-36" />
                ) : (
                  <div className="h-36 w-36 animate-pulse rounded bg-zinc-200" />
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              onClick={downloadQr}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download QR PNG
            </button>

            {mode === "owner" && onTogglePublicStats && (
              <label className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-3 py-2.5 cursor-pointer">
                <span className="text-xs text-zinc-300">Public stats page</span>
                <input
                  type="checkbox"
                  checked={data.link.is_public_stats}
                  onChange={(e) => onTogglePublicStats(e.target.checked)}
                  className="h-4 w-4 accent-indigo-500 cursor-pointer"
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <BreakdownCard title="Top Referrers" items={data.referrers} empty="No referrers logged yet." />
        <BreakdownCard title="Devices" items={data.devices} empty="No device data yet." />
        <BreakdownCard title="Browsers" items={data.browsers} empty="No browser data yet." />
        <BreakdownCard title="Countries" items={data.countries} empty="No country data yet." />
      </div>

      {/* Recent Clicks Log */}
      <div className="mt-6 rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Recent Redirect Activity</h2>
            <p className="text-xs text-zinc-400">Latest 20 clicks recorded in PostgreSQL</p>
          </div>
          <Laptop className="h-4 w-4 text-zinc-500" />
        </div>

        {data.recentClicks.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">
            No clicks yet. Open your short link in a new tab and hit Refresh to see live analytics!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400">
                  <th className="pb-2.5 pr-4 font-medium">Time</th>
                  <th className="pb-2.5 pr-4 font-medium">Referrer</th>
                  <th className="pb-2.5 pr-4 font-medium">Device / OS</th>
                  <th className="pb-2.5 pr-4 font-medium">Browser</th>
                  <th className="pb-2.5 font-medium">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {data.recentClicks.map((row) => (
                  <tr key={row.id} className="text-zinc-300">
                    <td className="py-2.5 pr-4 whitespace-nowrap font-mono text-zinc-400">
                      {new Date(row.clicked_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-white">{row.referrer}</td>
                    <td className="py-2.5 pr-4">
                      {row.device_type} · <span className="text-zinc-400">{row.os}</span>
                    </td>
                    <td className="py-2.5 pr-4">{row.browser}</td>
                    <td className="py-2.5">{row.country}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-400">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900">
          {icon}
        </span>
      </div>
      <div className="mt-3 truncate text-2xl font-semibold tracking-tight text-white">{value}</div>
      <p className="mt-1 text-xs text-zinc-500">{sub}</p>
    </div>
  );
}

function BreakdownCard({
  title,
  items,
  empty,
}: {
  title: string;
  items: AnalyticsBucket[];
  empty: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-5 sm:p-6">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-6 text-center text-xs text-zinc-500">{empty}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.name}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="truncate font-medium text-zinc-200">{item.name}</span>
                <span className="font-mono text-zinc-400">
                  {item.count} <span className="text-zinc-600">({item.percentage}%)</span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                  style={{ width: `${Math.max(4, item.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
