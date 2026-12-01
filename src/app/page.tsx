import Link from "next/link";
import { ArrowUpRight, Globe } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { HomeShortener } from "@/components/HomeShortener";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SAMPLE_LINKS = [
  { slug: "/portfolio-demo", dest: "https://nextjs.org/docs", clicks: "48", status: "Active" },
  { slug: "/github-showcase", dest: "https://github.com/vercel/next.js", clicks: "34", status: "Active" },
  { slug: "/neon-postgres", dest: "https://neon.tech/docs/introduction", clicks: "22", status: "Active" },
];

export default async function HomePage() {
  const user = await getSession();

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0F12] text-[#F3F5F8]">
      <Navbar initialUser={user} />

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
          {/* Clean Hero Header */}
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#F3F5F8] sm:text-5xl leading-[1.08]">
              Short links with real-time{" "}
              <span className="bg-gradient-to-r from-[#10B981] to-[#38BDF8] bg-clip-text text-transparent">
                click telemetry.
              </span>
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#949BA8]">
              Create custom short URLs, generate downloadable QR codes, schedule expirations, and
              inspect referrers, devices, browsers, and countries in real time.
            </p>
          </div>

          {/* Command-Style Shortener */}
          <div className="mt-8">
            <HomeShortener />
          </div>

          {/* Live Obsidian Pro Dashboard Preview Strip */}
          <div className="mt-10 space-y-4">
            {/* Unified KPI Strip Preview */}
            <div className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-xl border border-[#232830] bg-[#13171D] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
              <div className="p-4 sm:px-5">
                <div className="text-[11px] font-medium text-[#8B93A1]">Tracked Events</div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-xl font-semibold tabular-nums text-[#F3F5F8]">130+</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#10B981]" />
                </div>
              </div>
              <div className="border-l border-[#222831] p-4 sm:px-5">
                <div className="text-[11px] font-medium text-[#8B93A1]">Redirect Engine</div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#F3F5F8]">
                  HTTP 302
                </div>
              </div>
              <div className="border-t border-[#222831] lg:border-t-0 lg:border-l p-4 sm:px-5">
                <div className="text-[11px] font-medium text-[#8B93A1]">Database</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-base font-semibold text-[#F3F5F8]">
                  <Globe className="h-4 w-4 text-[#38BDF8]" />
                  PostgreSQL
                </div>
              </div>
              <div
                className="border-t border-l border-[#222831] lg:border-t-0 p-4 sm:px-5"
                style={{
                  background:
                    "radial-gradient(circle at 80% 45%, rgba(56, 189, 248, 0.14), rgba(16, 185, 129, 0.04) 55%, transparent 80%)",
                }}
              >
                <div className="text-[11px] font-medium text-[#8B93A1]">Rate Limit</div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#F3F5F8]">
                  30 req / min
                </div>
              </div>
            </div>

            {/* Interactive Sample Telemetry Preview Table */}
            <div className="rounded-xl border border-[#232830] bg-[#13171D] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
              <div className="flex items-center justify-between border-b border-[#222831] px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  <span className="text-xs font-semibold text-[#F3F5F8]">
                    Live Telemetry Examples
                  </span>
                </div>
                <Link
                  href="/stats/portfolio-demo"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#2DD4BF] hover:underline"
                >
                  Inspect /stats/portfolio-demo
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#222831] bg-[#10141A] text-[11px] text-[#7C8594]">
                      <th className="py-2.5 pl-5 pr-3 font-medium">Short Link</th>
                      <th className="py-2.5 px-3 font-medium">Destination</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 pl-3 pr-5 font-medium text-right">Public Stats</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D222B]">
                    {SAMPLE_LINKS.map((row) => (
                      <tr key={row.slug} className="transition hover:bg-[#191E26]">
                        <td className="py-3 pl-5 pr-3 font-mono text-xs font-medium text-[#2DD4BF]">
                          {row.slug}
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#949BA8]">
                          {row.dest}
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#949BA8]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right">
                          <Link
                            href={`/stats${row.slug}`}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#F3F5F8] hover:text-[#2DD4BF]"
                          >
                            View chart
                            <ArrowUpRight className="h-3 w-3 text-[#10B981]" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1D222B] bg-[#0A0C0F]">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-5 text-xs text-[#6B7280] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <span className="font-medium text-[#F3F5F8]">LinkPulse</span>
            <span className="mx-2 text-[#313844]">·</span>
            <span>Built by Wojciech Kozłowski</span>
          </div>
          <div className="font-mono text-[11px]">
            Next.js · TypeScript · Tailwind CSS · PostgreSQL
          </div>
        </div>
      </footer>
    </div>
  );
}
