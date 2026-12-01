import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { HomeShortener } from "@/components/HomeShortener";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SPEC_ITEMS = [
  {
    index: "01",
    title: "Direct HTTP Redirects",
    detail:
      "Server-rendered slug resolution backed by indexed PostgreSQL lookups, recording referrer, device, browser, OS, and region headers per click.",
    meta: "307 · PostgreSQL",
  },
  {
    index: "02",
    title: "14-Day Telemetry",
    detail:
      "Time-series click aggregation with zero-filled UTC daily buckets, proportional referrer & device breakdowns, and a live 20-event activity ledger.",
    meta: "SQL GROUP BY · UTC",
  },
  {
    index: "03",
    title: "Lifecycle & Abuse Controls",
    detail:
      "Schedule expiration timestamps, pause/resume active routes without losing historical clicks, and protect write endpoints with sliding-window rate limits.",
    meta: "30 req/min · Zod",
  },
  {
    index: "04",
    title: "QR & Shareable Stats",
    detail:
      "Every shortened URL generates a crisp 512px PNG QR code on demand and supports an optional public analytics endpoint at /stats/[alias].",
    meta: "512px PNG · Public URL",
  },
];

const SPECIMEN_BARS = [14, 22, 18, 31, 27, 42, 36, 54, 49, 68, 61, 82, 74, 96];

export default async function HomePage() {
  const user = await getSession();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EE] bg-drafting text-[#141413]">
      <Navbar initialUser={user} />

      <main className="flex-1">
        {/* Asymmetric 12-Column Swiss Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            {/* Left 7 Cols: Editorial Headline + Interactive Shortener */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8A867C]">
                <span className="h-px w-8 bg-[#141413]" />
                URL Shortener &amp; Click Telemetry
              </div>

              <h1 className="mt-5 font-display text-5xl leading-[0.96] tracking-[-0.02em] text-[#141413] sm:text-7xl">
                Short links with{" "}
                <span className="italic text-[#141413]">architectural</span>{" "}
                clarity<span className="text-[#D9441E]">.</span>
              </h1>

              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#5D5A52]">
                Generate clean short aliases, attach expiration dates or QR codes, and inspect
                every redirect in real time—referrers, devices, browsers, and geography logged
                straight to PostgreSQL.
              </p>

              <div className="mt-8">
                <HomeShortener />
              </div>
            </div>

            {/* Right 5 Cols: Tactile Telemetry Specimen Card */}
            <div className="lg:col-span-5 lg:mt-4">
              <div className="border border-[#DFDCD2] bg-white">
                <div className="flex items-center justify-between border-b border-[#DFDCD2] bg-[#FAF9F5] px-5 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5D5A52]">
                    Specimen · /portfolio-demo
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#146C4B]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#146C4B]" />
                    Live
                  </span>
                </div>

                <div className="p-5">
                  <div className="grid grid-cols-3 border-b border-[#DFDCD2] pb-4">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A867C]">
                        14D Clicks
                      </div>
                      <div className="mt-1 font-display text-3xl tabular-nums text-[#141413]">
                        48
                      </div>
                    </div>
                    <div className="border-l border-[#DFDCD2] pl-4">
                      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A867C]">
                        Top Source
                      </div>
                      <div className="mt-2 font-mono text-xs font-medium text-[#141413]">
                        github.com
                      </div>
                    </div>
                    <div className="border-l border-[#DFDCD2] pl-4">
                      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A867C]">
                        Redirect
                      </div>
                      <div className="mt-2 font-mono text-xs font-medium text-[#D9441E]">
                        HTTP 307
                      </div>
                    </div>
                  </div>

                  {/* Precision Bar Sparkline */}
                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#8A867C]">
                      <span>Daily Velocity</span>
                      <span>14D UTC</span>
                    </div>
                    <div className="flex h-24 items-end gap-1.5 border-b border-[#DFDCD2] pb-2">
                      {SPECIMEN_BARS.map((height, idx) => (
                        <div
                          key={idx}
                          className="flex-1 transition-colors"
                          style={{
                            height: `${height}%`,
                            backgroundColor: idx >= 12 ? "#D9441E" : "#141413",
                            opacity: idx >= 12 ? 1 : 0.16 + (idx / SPECIMEN_BARS.length) * 0.65,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Mini Redirect Log */}
                  <div className="mt-4 space-y-2 font-mono text-[11px]">
                    <div className="flex items-center justify-between text-[#5D5A52]">
                      <span>github.com</span>
                      <span className="text-[#8A867C]">Chrome · macOS</span>
                      <span className="text-[#141413]">PL</span>
                    </div>
                    <div className="flex items-center justify-between text-[#5D5A52]">
                      <span>linkedin.com</span>
                      <span className="text-[#8A867C]">Safari · iOS</span>
                      <span className="text-[#141413]">DE</span>
                    </div>
                    <div className="flex items-center justify-between text-[#5D5A52]">
                      <span>Direct</span>
                      <span className="text-[#8A867C]">Firefox · Win</span>
                      <span className="text-[#141413]">US</span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#DFDCD2] pt-4">
                    <Link
                      href="/stats/portfolio-demo"
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#141413] transition hover:text-[#D9441E]"
                    >
                      Inspect full public telemetry sheet
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#D9441E]" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Architectural 4-Column Specification Ledger */}
        <section className="border-t border-[#DFDCD2] bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
            <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A867C]">
                  System Specification
                </p>
                <h2 className="mt-1 font-display text-3xl text-[#141413] sm:text-4xl">
                  Engineered for fast redirects &amp; honest data.
                </h2>
              </div>
              <Link
                href="/api/health"
                className="font-mono text-[11px] text-[#5D5A52] underline decoration-[#DFDCD2] underline-offset-4 hover:text-[#141413]"
              >
                GET /api/health →
              </Link>
            </div>

            <div className="grid grid-cols-1 border-t border-[#DFDCD2] md:grid-cols-2 lg:grid-cols-4">
              {SPEC_ITEMS.map((item, idx) => (
                <div
                  key={item.index}
                  className={`py-6 ${
                    idx > 0 ? "border-t border-[#DFDCD2] md:border-t-0" : ""
                  } ${idx % 2 === 1 ? "md:border-l md:pl-6" : "md:pr-6"} ${
                    idx >= 2 ? "md:border-t lg:border-t-0" : ""
                  } ${idx > 0 ? "lg:border-l lg:px-6" : "lg:pr-6"}`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#D9441E] font-medium">{item.index}</span>
                    <span className="text-[#8A867C]">{item.meta}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold tracking-[-0.01em] text-[#141413]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5D5A52]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DFDCD2] bg-[#F6F4EE]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[#5D5A52] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 bg-[#D9441E]" />
            <span className="font-medium text-[#141413]">LinkPulse</span>
            <span className="text-[#8A867C]">·</span>
            <span>Built by Wojciech Kozłowski</span>
          </div>
          <div className="font-mono text-[11px] text-[#8A867C]">
            Next.js · TypeScript · Tailwind CSS · PostgreSQL
          </div>
        </div>
      </footer>
    </div>
  );
}
