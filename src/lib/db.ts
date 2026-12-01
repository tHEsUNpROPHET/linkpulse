import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { generateId } from "./utils";

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaPromise: Promise<void> | null = null;

export function getDb(): NeonQueryFunction<false, false> {
  if (cachedSql) return cachedSql;
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error(
      "Missing DATABASE_URL (or POSTGRES_URL) environment variable. Connect Neon Postgres in Vercel Storage or add it to .env.local."
    );
  }
  cachedSql = neon(connectionString);
  return cachedSql;
}

export async function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const sql = getDb();

      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS links (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
          slug TEXT UNIQUE NOT NULL,
          original_url TEXT NOT NULL,
          title TEXT,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          is_public_stats BOOLEAN NOT NULL DEFAULT TRUE,
          expires_at TIMESTAMPTZ,
          click_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS clicks (
          id TEXT PRIMARY KEY,
          link_id TEXT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
          clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          referrer TEXT NOT NULL DEFAULT 'Direct',
          device_type TEXT NOT NULL DEFAULT 'Desktop',
          browser TEXT NOT NULL DEFAULT 'Unknown',
          os TEXT NOT NULL DEFAULT 'Unknown',
          country TEXT NOT NULL DEFAULT 'Unknown'
        )
      `;

      await sql`CREATE INDEX IF NOT EXISTS idx_links_slug ON links(slug)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_links_user_id ON links(user_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_clicks_link_id_clicked_at ON clicks(link_id, clicked_at DESC)`;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }

  return schemaPromise;
}

export interface DbUser {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

export interface DbLink {
  id: string;
  user_id: string | null;
  slug: string;
  original_url: string;
  title: string | null;
  is_active: boolean;
  is_public_stats: boolean;
  expires_at: string | null;
  click_count: number;
  created_at: string;
  updated_at: string;
}

export const DEMO_EMAIL = "demo@linkpulse.dev";

export async function ensureDemoUserWithSeedData(): Promise<DbUser> {
  await ensureSchema();
  const sql = getDb();

  const existing = (await sql`
    SELECT id, email, name, created_at FROM users WHERE email = ${DEMO_EMAIL} LIMIT 1
  `) as DbUser[];

  let user: DbUser;
  if (existing.length > 0) {
    user = existing[0];
  } else {
    const id = generateId("usr");
    const passwordHash = await bcrypt.hash("demo-linkpulse-2026", 10);
    const inserted = (await sql`
      INSERT INTO users (id, email, name, password_hash)
      VALUES (${id}, ${DEMO_EMAIL}, ${"Demo Workspace"}, ${passwordHash})
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, email, name, created_at
    `) as DbUser[];
    user = inserted[0];
  }

  // Check if demo user already has links
  const countRows = (await sql`
    SELECT COUNT(*)::int AS count FROM links WHERE user_id = ${user.id}
  `) as { count: number }[];

  if ((countRows[0]?.count ?? 0) === 0) {
    await seedDemoLinksAndClicks(user.id);
  }

  return user;
}

async function seedDemoLinksAndClicks(userId: string): Promise<void> {
  const sql = getDb();

  const sampleLinks = [
    {
      slug: "portfolio-demo",
      title: "Full-Stack Developer Portfolio",
      original_url: "https://nextjs.org/docs",
      is_active: true,
      is_public_stats: true,
      expires_at: null,
      targetClicks: 48,
    },
    {
      slug: "github-showcase",
      title: "GitHub Open Source Showcase",
      original_url: "https://github.com/vercel/next.js",
      is_active: true,
      is_public_stats: true,
      expires_at: null,
      targetClicks: 34,
    },
    {
      slug: "neon-postgres",
      title: "Neon Serverless Postgres Architecture",
      original_url: "https://neon.tech/docs/introduction",
      is_active: true,
      is_public_stats: true,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      targetClicks: 22,
    },
    {
      slug: "launch-deck",
      title: "Q4 Product Launch Deck (Paused)",
      original_url: "https://vercel.com/templates",
      is_active: false,
      is_public_stats: false,
      expires_at: null,
      targetClicks: 15,
    },
    {
      slug: "early-access",
      title: "Beta Invite Link (Expired Sample)",
      original_url: "https://tailwindcss.com/docs",
      is_active: true,
      is_public_stats: true,
      expires_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      targetClicks: 11,
    },
  ];

  const referrers = ["linkedin.com", "github.com", "Direct", "x.com", "news.ycombinator.com", "google.com"];
  const devices = [
    { device: "Desktop", browser: "Chrome", os: "Windows" },
    { device: "Desktop", browser: "Chrome", os: "macOS" },
    { device: "Desktop", browser: "Safari", os: "macOS" },
    { device: "Desktop", browser: "Firefox", os: "Linux" },
    { device: "Mobile", browser: "Safari", os: "iOS" },
    { device: "Mobile", browser: "Chrome", os: "Android" },
    { device: "Tablet", browser: "Safari", os: "iOS" },
  ];
  const countries = ["PL", "US", "DE", "GB", "CA", "NL", "FR"];

  const now = Date.now();

  for (const item of sampleLinks) {
    const linkId = generateId("lnk");
    const inserted = (await sql`
      INSERT INTO links (id, user_id, slug, original_url, title, is_active, is_public_stats, expires_at, click_count)
      VALUES (
        ${linkId},
        ${userId},
        ${item.slug},
        ${item.original_url},
        ${item.title},
        ${item.is_active},
        ${item.is_public_stats},
        ${item.expires_at},
        ${item.targetClicks}
      )
      ON CONFLICT (slug) DO NOTHING
      RETURNING id
    `) as { id: string }[];

    if (inserted.length === 0) continue;

    // Batch insert realistic clicks over the last 14 days
    const ids: string[] = [];
    const timestamps: string[] = [];
    const refs: string[] = [];
    const devTypes: string[] = [];
    const browsers: string[] = [];
    const osList: string[] = [];
    const countryList: string[] = [];

    for (let i = 0; i < item.targetClicks; i++) {
      // Skew slightly toward recent days for a nice rising analytics chart
      const dayFraction = Math.pow(Math.random(), 1.45);
      const offsetMs = Math.floor(dayFraction * 13.5 * 24 * 60 * 60 * 1000);
      const dev = devices[(i * 3 + Math.floor(Math.random() * devices.length)) % devices.length];
      ids.push(generateId("clk"));
      timestamps.push(new Date(now - offsetMs).toISOString());
      refs.push(referrers[(i + Math.floor(Math.random() * 3)) % referrers.length]);
      devTypes.push(dev.device);
      browsers.push(dev.browser);
      osList.push(dev.os);
      countryList.push(countries[(i * 2 + Math.floor(Math.random() * 3)) % countries.length]);
    }

    await sql`
      INSERT INTO clicks (id, link_id, clicked_at, referrer, device_type, browser, os, country)
      SELECT
        u.id,
        ${linkId},
        u.clicked_at::timestamptz,
        u.referrer,
        u.device_type,
        u.browser,
        u.os,
        u.country
      FROM UNNEST(
        ${ids}::text[],
        ${timestamps}::text[],
        ${refs}::text[],
        ${devTypes}::text[],
        ${browsers}::text[],
        ${osList}::text[],
        ${countryList}::text[]
      ) AS u(id, clicked_at, referrer, device_type, browser, os, country)
    `;
  }
}
