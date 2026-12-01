import { NextResponse } from "next/server";
import { ensureSchema, getDb, type DbLink } from "@/lib/db";
import { getLinkAnalytics } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await ensureSchema();
    const sql = getDb();

    const rows = (await sql`
      SELECT id, user_id, slug, original_url, title, is_active, is_public_stats,
             expires_at, click_count, created_at, updated_at
      FROM links
      WHERE LOWER(slug) = LOWER(${slug})
      LIMIT 1
    `) as DbLink[];

    if (rows.length === 0) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const link = rows[0];
    if (!link.is_public_stats) {
      return NextResponse.json(
        { error: "Public analytics are disabled for this link." },
        { status: 403 }
      );
    }

    const analytics = await getLinkAnalytics(link);
    return NextResponse.json(analytics);
  } catch (err) {
    console.error("GET /api/stats/[slug] error:", err);
    return NextResponse.json({ error: "Failed to load public analytics." }, { status: 500 });
  }
}
