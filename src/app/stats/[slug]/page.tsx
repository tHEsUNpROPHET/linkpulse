"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { AnalyticsView } from "@/components/AnalyticsView";
import type { LinkAnalyticsPayload } from "@/lib/analytics";

export default function PublicStatsPage() {
  const params = useParams<{ slug: string }>();
  const [data, setData] = useState<LinkAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    const res = await fetch(`/api/stats/${encodeURIComponent(params.slug)}`);
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Public stats are unavailable for this link.");
      return;
    }
    setData(json);
    setError(null);
  }, [params.slug]);

  useEffect(() => {
    let active = true;
    fetch(`/api/stats/${encodeURIComponent(params.slug)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(json.error || "Public stats are unavailable for this link.");
        } else {
          setData(json);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("Failed to load public statistics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await fetchStats();
    } catch {
      setError("Failed to load public statistics.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EE]">
      <Navbar />
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-4">
            <div className="h-10 w-64 animate-pulse bg-[#EFECE4]" />
            <div className="h-72 animate-pulse bg-white border border-[#DFDCD2]" />
          </div>
        ) : error || !data ? (
          <div className="mx-auto max-w-md px-4 py-20 text-center">
            <div className="border border-[#141413] bg-white p-8 shadow-[4px_4px_0px_#141413]">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D9441E]">
                Access Restricted
              </p>
              <h1 className="mt-2 font-display text-3xl text-[#141413]">Stats Unavailable</h1>
              <p className="mt-2 text-xs text-[#5D5A52]">{error}</p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-1.5 bg-[#141413] px-4 py-2 text-xs font-medium text-[#F6F4EE] hover:bg-[#2E2D2A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Return to LinkPulse
              </Link>
            </div>
          </div>
        ) : (
          <AnalyticsView
            data={data}
            mode="public"
            onRefresh={handleRefresh}
            refreshing={refreshing}
          />
        )}
      </main>
      <footer className="border-t border-[#DFDCD2] bg-[#F6F4EE]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-[#8A867C] sm:px-6">
          <span>LinkPulse · Built by Wojciech Kozłowski</span>
          <span className="font-mono text-[11px]">Public Telemetry</span>
        </div>
      </footer>
    </div>
  );
}
