import { getDb, type DbLink } from "./db";
import { formatCountryName } from "./utils";

export interface AnalyticsBucket {
  name: string;
  count: number;
  percentage: number;
}

export interface TimelinePoint {
  date: string;
  label: string;
  clicks: number;
}

export interface RecentClickRow {
  id: string;
  clicked_at: string;
  referrer: string;
  device_type: string;
  browser: string;
  os: string;
  country: string;
}

export interface LinkAnalyticsPayload {
  link: DbLink;
  totalClicks: number;
  clicksLast24h: number;
  clicksLast7d: number;
  timeline: TimelinePoint[];
  referrers: AnalyticsBucket[];
  devices: AnalyticsBucket[];
  browsers: AnalyticsBucket[];
  countries: AnalyticsBucket[];
  recentClicks: RecentClickRow[];
}

function toBuckets(
  rows: { name: string; count: number }[],
  total: number,
  mapper?: (v: string) => string
): AnalyticsBucket[] {
  return rows.map((r) => ({
    name: mapper ? mapper(r.name) : r.name,
    count: Number(r.count),
    percentage: total > 0 ? Math.round((Number(r.count) / total) * 100) : 0,
  }));
}

export async function getLinkAnalytics(link: DbLink): Promise<LinkAnalyticsPayload> {
  const sql = getDb();

  const [
    rawSummaryRows,
    rawTimelineRows,
    rawReferrerRows,
    rawDeviceRows,
    rawBrowserRows,
    rawCountryRows,
    rawRecentClicks,
  ] = await Promise.all([
    sql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE clicked_at >= NOW() - INTERVAL '24 hours')::int AS last_24h,
        COUNT(*) FILTER (WHERE clicked_at >= NOW() - INTERVAL '7 days')::int AS last_7d
      FROM clicks
      WHERE link_id = ${link.id}
    `,
    sql`
      SELECT
        TO_CHAR(DATE_TRUNC('day', clicked_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS clicks
      FROM clicks
      WHERE link_id = ${link.id}
        AND clicked_at >= NOW() - INTERVAL '14 days'
      GROUP BY 1
      ORDER BY 1 ASC
    `,
    sql`
      SELECT referrer AS name, COUNT(*)::int AS count
      FROM clicks
      WHERE link_id = ${link.id}
      GROUP BY referrer
      ORDER BY count DESC
      LIMIT 8
    `,
    sql`
      SELECT device_type AS name, COUNT(*)::int AS count
      FROM clicks
      WHERE link_id = ${link.id}
      GROUP BY device_type
      ORDER BY count DESC
    `,
    sql`
      SELECT browser AS name, COUNT(*)::int AS count
      FROM clicks
      WHERE link_id = ${link.id}
      GROUP BY browser
      ORDER BY count DESC
      LIMIT 6
    `,
    sql`
      SELECT country AS name, COUNT(*)::int AS count
      FROM clicks
      WHERE link_id = ${link.id}
      GROUP BY country
      ORDER BY count DESC
      LIMIT 8
    `,
    sql`
      SELECT id, clicked_at, referrer, device_type, browser, os, country
      FROM clicks
      WHERE link_id = ${link.id}
      ORDER BY clicked_at DESC
      LIMIT 20
    `,
  ]);

  const summaryRows = rawSummaryRows as { total: number; last_24h: number; last_7d: number }[];
  const timelineRows = rawTimelineRows as { day: string; clicks: number }[];
  const referrerRows = rawReferrerRows as { name: string; count: number }[];
  const deviceRows = rawDeviceRows as { name: string; count: number }[];
  const browserRows = rawBrowserRows as { name: string; count: number }[];
  const countryRows = rawCountryRows as { name: string; count: number }[];
  const recentClicks = rawRecentClicks as RecentClickRow[];

  const summary = summaryRows[0] ?? { total: 0, last_24h: 0, last_7d: 0 };
  const totalClicks = Math.max(Number(summary.total), Number(link.click_count));

  // Build zero-filled 14-day UTC series
  const dayMap = new Map(timelineRows.map((r) => [r.day, Number(r.clicks)]));
  const timeline: TimelinePoint[] = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    timeline.push({
      date: iso,
      label,
      clicks: dayMap.get(iso) ?? 0,
    });
  }

  return {
    link,
    totalClicks,
    clicksLast24h: Number(summary.last_24h),
    clicksLast7d: Number(summary.last_7d),
    timeline,
    referrers: toBuckets(referrerRows, summary.total),
    devices: toBuckets(deviceRows, summary.total),
    browsers: toBuckets(browserRows, summary.total),
    countries: toBuckets(countryRows, summary.total, formatCountryName),
    recentClicks: recentClicks.map((c) => ({
      ...c,
      country: formatCountryName(c.country),
    })),
  };
}
