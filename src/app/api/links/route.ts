import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSchema, getDb, type DbLink } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {
  formatCountryName,
  generateId,
  generateSlug,
  getClientIp,
  normalizeAndValidateUrl,
  validateCustomSlug,
} from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const createLinkSchema = z.object({
  url: z.string().min(1, "Destination URL is required.").max(2048),
  slug: z.string().max(40).optional().or(z.literal("")),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  expiresAt: z.string().optional().nullable(),
  isPublicStats: z.boolean().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureSchema();
    const sql = getDb();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const status = searchParams.get("status") || "all";

    const [rawAllLinks, rawTimelineRows, rawCountryRows] = await Promise.all([
      sql`
        SELECT id, user_id, slug, original_url, title, is_active, is_public_stats,
               expires_at, click_count, created_at, updated_at
        FROM links
        WHERE user_id = ${user.id}
        ORDER BY created_at DESC
      `,
      sql`
        SELECT
          TO_CHAR(DATE_TRUNC('day', c.clicked_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
          COUNT(*)::int AS clicks
        FROM clicks c
        INNER JOIN links l ON l.id = c.link_id
        WHERE l.user_id = ${user.id}
          AND c.clicked_at >= NOW() - INTERVAL '14 days'
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      sql`
        SELECT c.country AS code, COUNT(*)::int AS count
        FROM clicks c
        INNER JOIN links l ON l.id = c.link_id
        WHERE l.user_id = ${user.id}
        GROUP BY c.country
        ORDER BY count DESC
        LIMIT 1
      `,
    ]);

    const allLinks = rawAllLinks as DbLink[];

    const countryRows = rawCountryRows as { code: string; count: number }[];
    const topCountry = countryRows[0] ? formatCountryName(countryRows[0].code) : "—";

    const timelineRows = rawTimelineRows as { day: string; clicks: number }[];
    const dayMap = new Map(timelineRows.map((r) => [r.day, Number(r.clicks)]));
    const timeline: { date: string; label: string; clicks: number }[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
      timeline.push({ date: iso, label, clicks: dayMap.get(iso) ?? 0 });
    }

    const now = Date.now();
    const isExpired = (l: DbLink) => Boolean(l.expires_at && new Date(l.expires_at).getTime() <= now);

    const summary = {
      totalLinks: allLinks.length,
      totalClicks: allLinks.reduce((acc, l) => acc + Number(l.click_count), 0),
      activeLinks: allLinks.filter((l) => l.is_active && !isExpired(l)).length,
      clicksToday: timeline[timeline.length - 1]?.clicks ?? 0,
      topCountry,
      topLink:
        allLinks.length > 0
          ? [...allLinks].sort((a, b) => Number(b.click_count) - Number(a.click_count))[0]
          : null,
    };

    const filtered = allLinks.filter((l) => {
      if (status === "active" && (!l.is_active || isExpired(l))) return false;
      if (status === "paused" && l.is_active) return false;
      if (status === "expired" && !isExpired(l)) return false;

      if (search) {
        const hay = `${l.slug} ${l.title ?? ""} ${l.original_url}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    return NextResponse.json({ links: filtered, summary, timeline });
  } catch (err) {
    console.error("GET /api/links error:", err);
    return NextResponse.json({ error: "Failed to load links." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const rl = checkRateLimit(`create-link:${ip}`, 30, 60_000);
    const rateHeaders = {
      "X-RateLimit-Limit": String(rl.limit),
      "X-RateLimit-Remaining": String(rl.remaining),
    };

    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. You can create up to 30 links per minute." },
        { status: 429, headers: { ...rateHeaders, "Retry-After": String(rl.resetSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = createLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid link payload." },
        { status: 400, headers: rateHeaders }
      );
    }

    const urlCheck = normalizeAndValidateUrl(parsed.data.url);
    if (!urlCheck.valid || !urlCheck.url) {
      return NextResponse.json(
        { error: urlCheck.error || "Invalid URL." },
        { status: 400, headers: rateHeaders }
      );
    }

    let finalSlug = "";
    if (parsed.data.slug && parsed.data.slug.trim().length > 0) {
      const slugCheck = validateCustomSlug(parsed.data.slug);
      if (!slugCheck.valid || !slugCheck.normalized) {
        return NextResponse.json(
          { error: slugCheck.error || "Invalid custom alias." },
          { status: 400, headers: rateHeaders }
        );
      }
      finalSlug = slugCheck.normalized;
    }

    let expiresAtIso: string | null = null;
    if (parsed.data.expiresAt) {
      const d = new Date(parsed.data.expiresAt);
      if (Number.isNaN(d.getTime())) {
        return NextResponse.json(
          { error: "Invalid expiration date." },
          { status: 400, headers: rateHeaders }
        );
      }
      expiresAtIso = d.toISOString();
    }

    await ensureSchema();
    const sql = getDb();
    const user = await getSession();

    if (finalSlug) {
      const existing = (await sql`
        SELECT id FROM links WHERE LOWER(slug) = LOWER(${finalSlug}) LIMIT 1
      `) as { id: string }[];
      if (existing.length > 0) {
        return NextResponse.json(
          { error: `The alias "/${finalSlug}" is already taken. Try another one.` },
          { status: 409, headers: rateHeaders }
        );
      }
    } else {
      // Generate unique 4-char ultra-short slug with collision retry
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidate = generateSlug(4);
        const existing = (await sql`
          SELECT id FROM links WHERE LOWER(slug) = LOWER(${candidate}) LIMIT 1
        `) as { id: string }[];
        if (existing.length === 0) {
          finalSlug = candidate;
          break;
        }
      }
      if (!finalSlug) {
        finalSlug = generateSlug(6);
      }
    }

    const id = generateId("lnk");
    const defaultTitle =
      parsed.data.title && parsed.data.title.trim().length > 0
        ? parsed.data.title.trim()
        : new URL(urlCheck.url).hostname.replace(/^www\./, "");
    const isPublicStats = parsed.data.isPublicStats ?? true;

    const inserted = (await sql`
      INSERT INTO links (id, user_id, slug, original_url, title, is_active, is_public_stats, expires_at)
      VALUES (
        ${id},
        ${user ? user.id : null},
        ${finalSlug},
        ${urlCheck.url},
        ${defaultTitle},
        TRUE,
        ${isPublicStats},
        ${expiresAtIso}
      )
      RETURNING id, user_id, slug, original_url, title, is_active, is_public_stats,
                expires_at, click_count, created_at, updated_at
    `) as DbLink[];

    return NextResponse.json(
      { link: inserted[0] },
      { status: 201, headers: rateHeaders }
    );
  } catch (err) {
    console.error("POST /api/links error:", err);
    return NextResponse.json({ error: "Failed to create short link." }, { status: 500 });
  }
}
