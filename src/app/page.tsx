import { BarChart3, Clock, Database, QrCode, ShieldCheck, Zap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { HomeShortener } from "@/components/HomeShortener";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSession();

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] bg-grid-subtle">
      <Navbar initialUser={user} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl"
          />

          <div className="mx-auto max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
              <Zap className="h-3.5 w-3.5" />
              Full-Stack Next.js + Neon PostgreSQL + Live Click Telemetry
            </div>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-6xl">
              Shorten links.{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-sky-400 bg-clip-text text-transparent">
                Measure every click.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Create branded short URLs with custom aliases, expiration controls, downloadable QR
              codes, and real-time referrer, device, browser, and country analytics.
            </p>
          </div>

          <div className="mt-10">
            <HomeShortener />
          </div>
        </section>

        {/* Feature & Architecture Grid */}
        <section className="border-t border-zinc-900 bg-zinc-950/60 px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Built for speed, reliability, and clear insights
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Every redirect is logged asynchronously to Serverless PostgreSQL and aggregated in
                real time.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FeatureCard
                icon={<BarChart3 className="h-5 w-5 text-indigo-400" />}
                title="Real-Time Click Analytics"
                description="Track 14-day click velocity, top referrers, device types, browsers, OS, and visitor country on every link."
              />
              <FeatureCard
                icon={<QrCode className="h-5 w-5 text-violet-400" />}
                title="Instant QR Code Generator"
                description="Every short URL automatically generates a high-resolution, downloadable PNG QR code ready for slides or print."
              />
              <FeatureCard
                icon={<Clock className="h-5 w-5 text-sky-400" />}
                title="Expiring & Pausable Links"
                description="Schedule automatic link expiration dates or pause/resume redirects anytime without breaking your dashboard history."
              />
              <FeatureCard
                icon={<ShieldCheck className="h-5 w-5 text-emerald-400" />}
                title="Rate Limiting & URL Validation"
                description="Sliding-window rate limiting on API routes, reserved route protection, and strict http(s) protocol sanitization."
              />
              <FeatureCard
                icon={<Database className="h-5 w-5 text-amber-400" />}
                title="Neon Serverless PostgreSQL"
                description="Normalized relational schema (users, links, clicks) with indexed lookups and SQL time-series aggregations."
              />
              <FeatureCard
                icon={<Zap className="h-5 w-5 text-rose-400" />}
                title="Public Shareable Stats Pages"
                description="Toggle public analytics on any link to share live performance dashboards at /stats/your-slug."
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-900 py-6 text-center text-xs text-zinc-500">
        LinkPulse — Full-Stack Portfolio Project built with Next.js, TypeScript, Tailwind CSS &amp;
        Neon Postgres
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/90 p-5 transition hover:border-zinc-700">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
        {icon}
      </div>
      <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{description}</p>
    </div>
  );
}
