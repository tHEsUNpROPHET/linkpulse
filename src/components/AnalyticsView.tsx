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
  Copy,
  Download,
  RefreshCw,
  Share2,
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
      color: { dark: "#141413", light: "#FFFFFF" },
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
    ? { label: "Paused", dot: "bg-[#9A6312]", cls: "text-[#9A6312] bg-[#FBF3E4]" }
    : isExpired
      ? { label: "Expired", dot: "bg-[#B4232C]", cls: "text-[#B4232C] bg-[#FCECED]" }
      : { label: "Active", dot: "bg-[#146C4B]", cls: "text-[#146C4B] bg-[#EAF4EF]" };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#DFDCD2] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {mode === "owner" ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5D5A52] transition hover:text-[#141413]"
            >
              <ArrowLeft className="h-3 w-3" />
              Dashboard
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D9441E]">
              <span className="h-1.5 w-1.5 bg-[#D9441E]" />
              Public Telemetry Sheet
            </span>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-4xl leading-none text-[#141413]">
              {data.link.title || `/${data.link.slug}`}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] ${statusBadge.cls}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
              {statusBadge.label}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
            <a
              href={shortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#D9441E] hover:underline underline-offset-4"
            >
              {shortUrl}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <span className="text-[#B8B3A6]">→</span>
            <a
              href={data.link.original_url}
              target="_blank"
              rel="noopener noreferrer"
              className="max-w-md truncate text-[#5D5A52] hover:text-[#141413]"
            >
              {data.link.original_url}
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => copyText(shortUrl, "short")}
            className="inline-flex items-center gap-1.5 border border-[#DFDCD2] bg-white px-3.5 py-2 font-mono text-[11px] font-medium text-[#141413] transition hover:border-[#141413] cursor-pointer"
          >
            {copiedShort ? <Check className="h-3.5 w-3.5 text-[#146C4B]" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedShort ? "Copied" : "Copy Link"}
          </button>

          {data.link.is_public_stats && (
            <button
              onClick={() => copyText(publicStatsUrl, "stats")}
              className="inline-flex items-center gap-1.5 border border-[#DFDCD2] bg-white px-3.5 py-2 font-mono text-[11px] font-medium text-[#141413] transition hover:border-[#141413] cursor-pointer"
            >
              {copiedStats ? <Check className="h-3.5 w-3.5 text-[#146C4B]" /> : <Share2 className="h-3.5 w-3.5" />}
              {copiedStats ? "Stats Copied" : "Share Stats"}
            </button>
          )}

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 bg-[#141413] px-3.5 py-2 font-mono text-[11px] font-medium text-[#F6F4EE] transition hover:bg-[#2E2D2A] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Continuous 4-Column KPI Strip */}
      <div className="mt-6 grid grid-cols-2 border border-[#DFDCD2] bg-white lg:grid-cols-4">
        <StatCell
          index="01"
          label="Total Clicks"
          value={data.totalClicks.toLocaleString()}
          sub="All-time redirects"
        />
        <StatCell
          index="02"
          label="Last 24 Hours"
          value={data.clicksLast24h.toLocaleString()}
          sub="Rolling window"
          borderLeft
        />
        <StatCell
          index="03"
          label="Last 7 Days"
          value={data.clicksLast7d.toLocaleString()}
          sub="Weekly volume"
          borderTopMobile
          borderLeftLg
        />
        <StatCell
          index="04"
          label="Top Referrer"
          value={data.referrers[0]?.name || "Direct"}
          sub={
            data.referrers[0]
              ? `${data.referrers[0].count} clicks (${data.referrers[0].percentage}%)`
              : "No clicks logged yet"
          }
          isMono
          borderTopMobile
          borderLeft
        />
      </div>

      {/* Chart + QR Panel */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 border border-[#DFDCD2] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-end justify-between border-b border-[#DFDCD2] pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
                Time Series · UTC
              </p>
              <h2 className="mt-0.5 font-display text-2xl leading-none text-[#141413]">
                Clicks Over Time
              </h2>
            </div>
            <span className="border border-[#DFDCD2] bg-[#FAF9F5] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
              14 Days
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.timeline} margin={{ top: 8, right: 16, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="vermilionFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D9441E" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#D9441E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke="#E5E2D8" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#8A867C", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  tickLine={false}
                  axisLine={{ stroke: "#DFDCD2" }}
                  padding={{ left: 6, right: 14 }}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#8A867C", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#141413",
                    borderColor: "#141413",
                    borderRadius: "2px",
                    fontSize: "11px",
                    fontFamily: "var(--font-mono)",
                    color: "#F6F4EE",
                  }}
                  itemStyle={{ color: "#F6F4EE" }}
                  labelStyle={{ color: "#A39E93", marginBottom: "2px" }}
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  name="Clicks"
                  stroke="#D9441E"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#vermilionFill)"
                  activeDot={{ r: 4, fill: "#D9441E", stroke: "#FFFFFF", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* QR Specimen & Sharing */}
        <div className="border border-[#DFDCD2] bg-white p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="border-b border-[#DFDCD2] pb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
                QR Specimen
              </p>
              <h2 className="mt-0.5 font-display text-2xl leading-none text-[#141413]">
                Scan &amp; Share
              </h2>
            </div>

            <div className="mt-5 flex justify-center">
              <div className="border border-[#DFDCD2] bg-white p-3">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrDataUrl} alt="QR Code" className="h-36 w-36" />
                ) : (
                  <div className="h-36 w-36 animate-pulse bg-[#EFECE4]" />
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              onClick={downloadQr}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-[#D9441E] px-3 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-white transition hover:bg-[#BC3614] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download PNG
            </button>

            {mode === "owner" && onTogglePublicStats && (
              <label className="flex items-center justify-between border border-[#DFDCD2] bg-[#FAF9F5] px-3 py-2.5 cursor-pointer">
                <span className="font-mono text-[11px] text-[#5D5A52]">Public stats URL</span>
                <input
                  type="checkbox"
                  checked={data.link.is_public_stats}
                  onChange={(e) => onTogglePublicStats(e.target.checked)}
                  className="h-4 w-4 accent-[#D9441E] cursor-pointer"
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* 2x2 Breakdown Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <BreakdownPanel index="01" title="Top Referrers" items={data.referrers} empty="No referrers logged yet." />
        <BreakdownPanel index="02" title="Devices" items={data.devices} empty="No device data yet." />
        <BreakdownPanel index="03" title="Browsers" items={data.browsers} empty="No browser data yet." />
        <BreakdownPanel index="04" title="Countries" items={data.countries} empty="No country data yet." />
      </div>

      {/* Recent Redirect Activity Ledger */}
      <div className="mt-6 border border-[#DFDCD2] bg-white">
        <div className="flex items-center justify-between border-b border-[#DFDCD2] bg-[#FAF9F5] px-5 py-3.5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
              Event Log · Latest 20
            </p>
            <h2 className="mt-0.5 font-display text-2xl leading-none text-[#141413]">
              Recent Redirect Activity
            </h2>
          </div>
        </div>

        {data.recentClicks.length === 0 ? (
          <p className="px-5 py-10 text-center text-xs text-[#5D5A52]">
            No clicks recorded yet. Open your short link in a new tab and click Refresh to inspect
            live telemetry.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DFDCD2] font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A867C]">
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">Referrer</th>
                  <th className="px-4 py-3 font-medium">Device / OS</th>
                  <th className="px-4 py-3 font-medium">Browser</th>
                  <th className="px-5 py-3 font-medium text-right">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {data.recentClicks.map((row) => (
                  <tr key={row.id} className="transition hover:bg-[#FAF9F5]">
                    <td className="px-5 py-3 whitespace-nowrap font-mono text-[11px] tabular-nums text-[#5D5A52]">
                      {new Date(row.clicked_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-[#141413]">
                      {row.referrer}
                    </td>
                    <td className="px-4 py-3 text-[#5D5A52]">
                      {row.device_type} <span className="text-[#B8B3A6]">·</span> {row.os}
                    </td>
                    <td className="px-4 py-3 text-[#5D5A52]">{row.browser}</td>
                    <td className="px-5 py-3 text-right font-mono text-[11px] text-[#141413]">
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

function StatCell({
  index,
  label,
  value,
  sub,
  isMono = false,
  borderLeft = false,
  borderLeftLg = false,
  borderTopMobile = false,
}: {
  index: string;
  label: string;
  value: string;
  sub: string;
  isMono?: boolean;
  borderLeft?: boolean;
  borderLeftLg?: boolean;
  borderTopMobile?: boolean;
}) {
  return (
    <div
      className={`p-5 ${borderLeft ? "border-l border-[#DFDCD2]" : ""} ${
        borderLeftLg ? "lg:border-l lg:border-[#DFDCD2]" : ""
      } ${borderTopMobile ? "border-t border-[#DFDCD2] lg:border-t-0" : ""}`}
    >
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
        <span className="text-[#8A867C]">{label}</span>
        <span className="text-[#D9441E]">{index}</span>
      </div>
      <div
        className={`mt-2.5 truncate tabular-nums text-[#141413] ${
          isMono ? "font-mono text-lg font-semibold pt-1" : "font-display text-4xl leading-none"
        }`}
      >
        {value}
      </div>
      <p className="mt-1.5 font-mono text-[11px] text-[#8A867C]">{sub}</p>
    </div>
  );
}

function BreakdownPanel({
  index,
  title,
  items,
  empty,
}: {
  index: string;
  title: string;
  items: AnalyticsBucket[];
  empty: string;
}) {
  return (
    <div className="border border-[#DFDCD2] bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between border-b border-[#DFDCD2] pb-3">
        <h3 className="font-display text-2xl leading-none text-[#141413]">{title}</h3>
        <span className="font-mono text-[10px] tracking-[0.12em] text-[#D9441E]">{index}</span>
      </div>

      {items.length === 0 ? (
        <p className="mt-6 text-center font-mono text-xs text-[#8A867C]">{empty}</p>
      ) : (
        <div className="mt-4 space-y-3.5">
          {items.map((item, i) => (
            <div key={item.name}>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="truncate font-medium text-[#141413]">{item.name}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#5D5A52]">
                  {item.count}{" "}
                  <span className="text-[#8A867C]">({item.percentage}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#EFECE4]">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(3, item.percentage)}%`,
                    backgroundColor: i === 0 ? "#D9441E" : "#141413",
                    opacity: i === 0 ? 1 : Math.max(0.25, 0.85 - i * 0.12),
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
