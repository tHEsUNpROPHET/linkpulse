import { NextResponse } from "next/server";
import { ensureSchema, getDb, type DbLink } from "@/lib/db";
import { generateId, parseReferrer, parseUserAgent } from "@/lib/utils";

export const dynamic = "force-dynamic";

function htmlStatusResponse(status: number, code: string, title: string, description: string) {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — LinkPulse</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0D0F12; color: #F3F5F8; font-family: system-ui, -apple-system, sans-serif; padding: 24px; }
    .card { width: 100%; max-width: 420px; background: #13171D; border: 1px solid #232830; border-radius: 12px; padding: 28px; box-sizing: border-box; }
    .code { font-family: ui-monospace, monospace; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #2DD4BF; }
    h1 { margin: 10px 0 0; font-size: 18px; font-weight: 600; }
    p { margin: 8px 0 0; font-size: 13px; line-height: 1.6; color: #949BA8; }
    a { display: inline-block; margin-top: 22px; background: #10B981; color: #041D15; font-size: 12px; font-weight: 600; text-decoration: none; padding: 9px 16px; border-radius: 8px; }
    a:hover { background: #34D399; }
  </style>
</head>
<body>
  <div class="card">
    <div class="code">Status · ${code}</div>
    <h1>${title}</h1>
    <p>${description}</p>
    <a href="/">Return to LinkPulse</a>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  let link: DbLink | null = null;
  try {
    await ensureSchema();
    const sql = getDb();
    const rows = (await sql`
      SELECT id, user_id, slug, original_url, title, is_active, is_public_stats,
             expires_at, click_count, created_at, updated_at
      FROM links
      WHERE LOWER(slug) = LOWER(${slug})
      LIMIT 1
    `) as DbLink[];
    link = rows[0] ?? null;
  } catch (err) {
    console.error("Redirect lookup error:", err);
    return htmlStatusResponse(
      503,
      "503",
      "Service Temporarily Unavailable",
      "We couldn't reach the link database right now. Please try again in a moment."
    );
  }

  if (!link) {
    return htmlStatusResponse(
      404,
      "404",
      "Short Link Not Found",
      `No destination matches "/${slug}". Check the spelling or create a new short link.`
    );
  }

  if (!link.is_active) {
    return htmlStatusResponse(
      410,
      "PAUSED",
      "This Link Is Paused",
      "The owner has temporarily paused redirects for this short link."
    );
  }

  if (link.expires_at && new Date(link.expires_at).getTime() <= Date.now()) {
    return htmlStatusResponse(
      410,
      "410",
      "This Link Has Expired",
      `"${link.title || link.slug}" reached its scheduled expiration time and is no longer active.`
    );
  }

  try {
    const ua = request.headers.get("user-agent");
    const referer = request.headers.get("referer");
    const country = request.headers.get("x-vercel-ip-country") || "Unknown";

    const { deviceType, browser, os } = parseUserAgent(ua);
    const referrerHost = parseReferrer(referer);
    const clickId = generateId("clk");
    const sql = getDb();

    await Promise.all([
      sql`
        INSERT INTO clicks (id, link_id, referrer, device_type, browser, os, country)
        VALUES (${clickId}, ${link.id}, ${referrerHost}, ${deviceType}, ${browser}, ${os}, ${country})
      `,
      sql`
        UPDATE links
        SET click_count = click_count + 1
        WHERE id = ${link.id}
      `,
    ]);
  } catch (err) {
    console.error("Failed to record click analytics:", err);
  }

  const response = NextResponse.redirect(link.original_url, 302);
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  return response;
}
