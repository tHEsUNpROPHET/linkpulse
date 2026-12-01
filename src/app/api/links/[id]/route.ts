import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureSchema, getDb, type DbLink } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getLinkAnalytics } from "@/lib/analytics";
import { normalizeAndValidateUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const updateLinkSchema = z.object({
  title: z.string().trim().max(120).optional(),
  url: z.string().min(1).max(2048).optional(),
  isActive: z.boolean().optional(),
  isPublicStats: z.boolean().optional(),
  expiresAt: z.string().nullable().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await ensureSchema();
    const sql = getDb();

    const rows = (await sql`
      SELECT id, user_id, slug, original_url, title, is_active, is_public_stats,
             expires_at, click_count, created_at, updated_at
      FROM links
      WHERE id = ${id} AND user_id = ${user.id}
      LIMIT 1
    `) as DbLink[];

    if (rows.length === 0) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const analytics = await getLinkAnalytics(rows[0]);
    return NextResponse.json(analytics);
  } catch (err) {
    console.error("GET /api/links/[id] error:", err);
    return NextResponse.json({ error: "Failed to load link analytics." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getDb();

    const existingRows = (await sql`
      SELECT id, user_id, slug, original_url, title, is_active, is_public_stats,
             expires_at, click_count, created_at, updated_at
      FROM links
      WHERE id = ${id} AND user_id = ${user.id}
      LIMIT 1
    `) as DbLink[];

    if (existingRows.length === 0) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const current = existingRows[0];
    let nextUrl = current.original_url;
    if (parsed.data.url !== undefined) {
      const check = normalizeAndValidateUrl(parsed.data.url);
      if (!check.valid || !check.url) {
        return NextResponse.json({ error: check.error || "Invalid URL." }, { status: 400 });
      }
      nextUrl = check.url;
    }

    let nextExpiresAt = current.expires_at;
    if (parsed.data.expiresAt !== undefined) {
      if (parsed.data.expiresAt === null || parsed.data.expiresAt === "") {
        nextExpiresAt = null;
      } else {
        const d = new Date(parsed.data.expiresAt);
        if (Number.isNaN(d.getTime())) {
          return NextResponse.json({ error: "Invalid expiration date." }, { status: 400 });
        }
        nextExpiresAt = d.toISOString();
      }
    }

    const nextTitle = parsed.data.title !== undefined ? parsed.data.title : current.title;
    const nextIsActive = parsed.data.isActive !== undefined ? parsed.data.isActive : current.is_active;
    const nextIsPublicStats =
      parsed.data.isPublicStats !== undefined ? parsed.data.isPublicStats : current.is_public_stats;

    const updated = (await sql`
      UPDATE links
      SET
        original_url = ${nextUrl},
        title = ${nextTitle},
        is_active = ${nextIsActive},
        is_public_stats = ${nextIsPublicStats},
        expires_at = ${nextExpiresAt},
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${user.id}
      RETURNING id, user_id, slug, original_url, title, is_active, is_public_stats,
                expires_at, click_count, created_at, updated_at
    `) as DbLink[];

    return NextResponse.json({ link: updated[0] });
  } catch (err) {
    console.error("PATCH /api/links/[id] error:", err);
    return NextResponse.json({ error: "Failed to update link." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await ensureSchema();
    const sql = getDb();

    const deleted = (await sql`
      DELETE FROM links
      WHERE id = ${id} AND user_id = ${user.id}
      RETURNING id
    `) as { id: string }[];

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("DELETE /api/links/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete link." }, { status: 500 });
  }
}
