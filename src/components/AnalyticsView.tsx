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
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Download,
  Globe,
  MousePointerClick,
  RefreshCw,
  Share2,
  TrendingUp,
} from "lucide-react";
import type { AnalyticsBucket, LinkAnalyticsPayload } from "@/lib/analytics";
import { useShortOrigin } from "@/lib/use-origin";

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
  const origin = useShortOrigin();
  const [now] = useState(() => Date.now());
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedShort, setCopiedShort] = useState(false);
  const [copiedStats, setCopiedStats] = useState(false);

  const shortUrl = `${origin}/${data.link.slug}`;
  const publicStatsUrl = `${origin}/stats/${data.link.slug}`;

  useEffect(() => {
    if (!origin) return;
    QRCode.toDataURL(`${origin}/${data.link.slug}`, {
      width: 320,
      margin: 3,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#FFFFFF" },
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
    ? { label: "Paused", dot: "bg-amber-400", cls: "text-amber-300 bg-amber-500/10 border-amber-500/20" }
    : isExpired
      ? { label: "Expired", dot: "bg-rose-400", cls: "text-rose-300 bg-rose-500/10 border-rose-500/20" }
      : { label: "Active", dot: "bg-[#10B981]", cls: "text-[#10B981] bg-[#10B981]/10 border-[#10B981]/20" };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {mode === "owner" ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#949BA8] transition hover:text-[#F3F5F8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#38BDF8]">
              <Globe className="h-3 w-3" />
              Public Live Telemetry
            </span>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#F3F5F8]">
              {data.link.title || `/${data.link.slug}`}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge.cls}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
              {statusBadge.label}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
            <a
              href={shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#10B981] hover:underline"
            >
              {shortUrl}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <span className="text-[#636B78]">→</span>
            <a
              href={data.link.original_url}
              target="_blank"
              rel="noopener noreferrer"
              className="max-w-md truncate text-[#949BA8] hover:text-[#F3F5F8]"
            >
              {data.link.original_url}
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => copyText(shortUrl, "short")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#232830] bg-[#14171C] px-3 py-1.5 text-xs font-medium text-[#F3F5F8] transition hover:border-[#313844] cursor-pointer"
          >
            {copiedShort ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5 text-[#949BA8]" />}
            {copiedShort ? "Copied" : "Copy Link"}
          </button>

          {data.link.is_public_stats && (
            <button
              onClick={() => copyText(publicStatsUrl, "stats")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#232830] bg-[#14171C] px-3 py-1.5 text-xs font-medium text-[#F3F5F8] transition hover:border-[#313844] cursor-pointer"
            >
              {copiedStats ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Share2 className="h-3.5 w-3.5 text-[#949BA8]" />}
              {copiedStats ? "Stats Copied" : "Share Stats"}
            </button>
          )}

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-[#062218] transition hover:bg-[#34D399] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Total Clicks"
          value={data.totalClicks.toLocaleString()}
          sub="All-time redirects"
          icon={<MousePointerClick className="h-4 w-4 text-[#10B981]" />}
        />
        <MetricCard
          label="Last 24 Hours"
          value={data.clicksLast24h.toLocaleString()}
          sub="Rolling window"
          icon={<Clock className="h-4 w-4 text-[#38BDF8]" />}
        />
        <MetricCard
          label="Last 7 Days"
          value={data.clicksLast7d.toLocaleString()}
          sub="Weekly velocity"
          icon={<TrendingUp className="h-4 w-4 text-[#10B981]" />}
        />
        <MetricCard
          label="Top Referrer"
          value={data.referrers[0]?.name || "Direct"}
          sub={
            data.referrers[0]
              ? `${data.referrers[0].count} clicks (${data.referrers[0].percentage}%)`
              : "No clicks logged yet"
          }
          isMono
          icon={<Globe className="h-4 w-4 text-[#38BDF8]" />}
        />
      </div>

      {/* Chart + QR Bento */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 panel-surface rounded-xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#F3F5F8]">14-Day Click Velocity</h2>
              <p className="text-xs text-[#636B78]">Daily redirect volume (UTC)</p>
            </div>
            <span className="rounded-md border border-[#232830] bg-[#0D0F12] px-2.5 py-1 font-mono text-[11px] text-[#949BA8]">
              14D
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.timeline} margin={{ top: 8, right: 18, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="analyticsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="analyticsStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E232B" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#636B78", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  tickLine={false}
                  axisLine={false}
                  padding={{ left: 6, right: 16 }}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#636B78", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0A0C0F",
                    borderColor: "#232830",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontFamily: "var(--font-mono)",
                    color: "#F3F5F8",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  name="Clicks"
                  stroke="url(#analyticsStroke)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#analyticsFill)"
                  activeDot={{ r: 4, fill: "#10B981", stroke: "#0D0F12", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* QR Specimen */}
        <div className="panel-surface rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F3F5F8]">QR Code</h2>
            <p className="mt-0.5 text-xs text-[#636B78]">Download high-res PNG for sharing</p>

            <div className="mt-5 flex justify-center">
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
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={downloadQr}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#232830] bg-[#191D24] py-2 text-xs font-medium text-[#F3F5F8] transition hover:border-[#313844] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#10B981]" />
                PNG
              </button>
              <a
                href={shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#232830] bg-[#0D0F12] py-2 text-xs font-medium text-[#F3F5F8] transition hover:border-[#313844]"
              >
                Open
                <ArrowUpRight className="h-3.5 w-3.5 text-[#38BDF8]" />
              </a>
            </div>

            {mode === "owner" && onTogglePublicStats && (
              <label className="flex items-center justify-between rounded-lg border border-[#232830] bg-[#0D0F12] px-3 py-2 cursor-pointer">
                <span className="text-xs text-[#949BA8]">Public stats URL</span>
                <input
                  type="checkbox"
                  checked={data.link.is_public_stats}
                  onChange={(e) => onTogglePublicStats(e.target.checked)}
                  className="h-4 w-4 accent-[#10B981] cursor-pointer"
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* 2x2 Breakdowns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BreakdownCard title="Top Referrers" items={data.referrers} empty="No referrers logged yet." />
        <BreakdownCard title="Devices" items={data.devices} empty="No device data yet." />
        <BreakdownCard title="Browsers" items={data.browsers} empty="No browser data yet." />
        <BreakdownCard title="Countries" items={data.countries} empty="No country data yet." />
      </div>

      {/* Recent Redirects Table */}
      <div className="panel-surface rounded-xl overflow-hidden">
        <div className="border-b border-[#232830] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#F3F5F8]">Recent Redirect Activity</h2>
          <p className="text-xs text-[#636B78]">Latest 20 clicks recorded in PostgreSQL</p>
        </div>

        {data.recentClicks.length === 0 ? (
          <p className="px-5 py-10 text-center text-xs text-[#636B78]">
            No clicks recorded yet. Open your short link in a new tab and click Refresh.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#232830] bg-[#101318] font-mono text-[10px] uppercase tracking-[0.1em] text-[#636B78]">
                  <th className="py-2.5 pl-5 pr-3 font-medium">Timestamp</th>
                  <th className="py-2.5 px-3 font-medium">Referrer</th>
                  <th className="py-2.5 px-3 font-medium">Device / OS</th>
                  <th className="py-2.5 px-3 font-medium">Browser</th>
                  <th className="py-2.5 pl-3 pr-5 font-medium text-right">Country</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E232B]">
                {data.recentClicks.map((row) => (
                  <tr key={row.id} className="transition hover:bg-[#191D24]/60">
                    <td className="py-2.5 pl-5 pr-3 whitespace-nowrap font-mono text-[11px] tabular-nums text-[#949BA8]">
                      {new Date(row.clicked_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs font-medium text-[#F3F5F8]">
                      {row.referrer}
                    </td>
                    <td className="py-2.5 px-3 text-[#949BA8]">
                      {row.device_type} · <span className="text-[#636B78]">{row.os}</span>
                    </td>
                    <td className="py-2.5 px-3 text-[#949BA8]">{row.browser}</td>
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono text-[11px] text-[#F3F5F8]">
                      {row.country}
                    </td>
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

function MetricCard({
  label,
  value,
  sub,
  icon,
  isMono = false,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  isMono?: boolean;
}) {
  return (
    <div className="panel-surface rounded-xl p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#949BA8]">{label}</span>
        {icon}
      </div>
      <div
        className={`mt-2.5 truncate tabular-nums font-semibold tracking-[-0.02em] text-[#F3F5F8] ${
          isMono ? "font-mono text-base pt-1" : "text-2xl"
        }`}
      >
        {value}
      </div>
      <p className="mt-1 text-[11px] text-[#636B78]">{sub}</p>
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
    <div className="panel-surface rounded-xl p-5">
      <h3 className="text-sm font-semibold text-[#F3F5F8]">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-6 text-center text-xs text-[#636B78]">{empty}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item, idx) => (
            <div key={item.name}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="truncate font-medium text-[#F3F5F8]">{item.name}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#949BA8]">
                  {item.count} <span className="text-[#636B78]">({item.percentage}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1D222B]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(4, item.percentage)}%`,
                    background:
                      idx === 0
                        ? "linear-gradient(90deg, #10B981, #38BDF8)"
                        : "#313844",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
