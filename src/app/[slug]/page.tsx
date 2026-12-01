import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ensureSchema, getDb, type DbLink } from "@/lib/db";
import { generateId, parseReferrer, parseUserAgent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RedirectSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let link: DbLink | null = null;
  let dbError = false;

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
    dbError = true;
  }

  if (dbError) {
    return (
      <StatusCard
        code="503"
        title="Service Temporarily Unavailable"
        description="We couldn't reach the link database right now. Please try again in a moment."
      />
    );
  }

  if (!link) {
    return (
      <StatusCard
        code="404"
        title="Short Link Not Found"
        description={`No destination matches "/${slug}". Check the spelling or create a new short link.`}
      />
    );
  }

  if (!link.is_active) {
    return (
      <StatusCard
        code="PAUSED"
        title="This Link Is Paused"
        description="The owner has temporarily paused redirects for this short link."
      />
    );
  }

  if (link.expires_at && new Date(link.expires_at).getTime() <= Date.now()) {
    return (
      <StatusCard
        code="410"
        title="This Link Has Expired"
        description={`"${link.title || link.slug}" reached its scheduled expiration time and is no longer active.`}
      />
    );
  }

  try {
    const reqHeaders = await headers();
    const ua = reqHeaders.get("user-agent");
    const referer = reqHeaders.get("referer");
    const country = reqHeaders.get("x-vercel-ip-country") || "Unknown";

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

  redirect(link.original_url);
}

function StatusCard({
  code,
  title,
  description,
}: {
  code: string;
  title: string;
  description: string;
}) {
  return (
    <main className="min-h-screen bg-[#F6F4EE] bg-drafting text-[#141413] flex items-center justify-center p-6">
      <div className="w-full max-w-md border border-[#141413] bg-white p-8 shadow-[5px_5px_0px_#141413]">
        <div className="font-mono text-xs uppercase tracking-[0.16em] text-[#D9441E]">
          Status · {code}
        </div>
        <h1 className="mt-3 font-display text-3xl text-[#141413]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5D5A52]">{description}</p>
        <div className="mt-7 border-t border-[#DFDCD2] pt-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-[#141413] px-4 py-2.5 text-xs font-medium text-[#F6F4EE] transition hover:bg-[#2E2D2A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to LinkPulse
          </Link>
        </div>
      </div>
    </main>
  );
}
