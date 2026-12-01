"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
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
    <div className="min-h-screen flex flex-col bg-[#09090b]">
      <Navbar />
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-zinc-900" />
            <div className="h-72 animate-pulse rounded-2xl bg-zinc-900" />
          </div>
        ) : error || !data ? (
          <div className="mx-auto max-w-md px-4 py-20 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
              <Lock className="h-5 w-5 text-zinc-400" />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-white">Stats Unavailable</h1>
            <p className="mt-1.5 text-xs text-zinc-400">{error}</p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to LinkPulse
            </Link>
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
    </div>
  );
}
