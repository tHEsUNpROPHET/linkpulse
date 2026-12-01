"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AnalyticsView } from "@/components/AnalyticsView";
import type { LinkAnalyticsPayload } from "@/lib/analytics";

export default function PublicStatsPage() {
  const params = useParams<{ slug: string }>();
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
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
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => {
        if (active) setUser(d.user ?? null);
      })
      .catch(() => {});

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
    <AppShell user={user}>
      {loading ? (
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-4">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#14171C]" />
          <div className="h-72 animate-pulse rounded-xl bg-[#14171C]" />
        </div>
      ) : error || !data ? (
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="panel-surface rounded-xl p-8">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#232830] bg-[#0D0F12]">
              <Lock className="h-4 w-4 text-[#949BA8]" />
            </div>
            <h1 className="mt-4 text-base font-semibold text-[#F3F5F8]">Stats Unavailable</h1>
            <p className="mt-1.5 text-xs text-[#949BA8]">{error}</p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#062218] hover:bg-[#34D399]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to LinkPulse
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
    </AppShell>
  );
}
