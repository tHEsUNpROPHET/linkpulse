import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Clock, Link2Off, ArrowLeft } from "lucide-react";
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
        icon={<AlertTriangle className="h-7 w-7 text-amber-400" />}
        title="Service Temporarily Unavailable"
        description="We couldn't reach the link database right now. Please try again in a moment."
      />
    );
  }

  if (!link) {
    return (
      <StatusCard
        icon={<Link2Off className="h-7 w-7 text-zinc-400" />}
        title="Short Link Not Found"
        description={`No destination matches "/${slug}". Check the spelling or create a new short link.`}
      />
    );
  }

  if (!link.is_active) {
    return (
      <StatusCard
        icon={<AlertTriangle className="h-7 w-7 text-amber-400" />}
        title="This Link Is Paused"
        description="The owner has temporarily paused redirects for this short link."
      />
    );
  }

  if (link.expires_at && new Date(link.expires_at).getTime() <= Date.now()) {
    return (
      <StatusCard
        icon={<Clock className="h-7 w-7 text-rose-400" />}
        title="This Link Has Expired"
        description={`"${link.title || link.slug}" reached its scheduled expiration time and is no longer active.`}
      />
    );
  }

  // Record click analytics before issuing the HTTP redirect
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

  // Must be outside try/catch because Next.js redirect() throws NEXT_REDIRECT
  redirect(link.original_url);
}

function StatusCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950/90 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
          {icon}
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-white">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">{description}</p>
        <div className="mt-7 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to LinkPulse
          </Link>
        </div>
      </div>
    </main>
  );
}
