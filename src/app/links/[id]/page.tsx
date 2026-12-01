"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { AnalyticsView } from "@/components/AnalyticsView";
import type { LinkAnalyticsPayload } from "@/lib/analytics";

export default function LinkAnalyticsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [data, setData] = useState<LinkAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    const res = await fetch(`/api/links/${params.id}`);
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Unable to load analytics.");
      return;
    }
    setData(json);
    setError(null);
  }, [params.id, router]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => {
        if (active) setUser(d.user ?? null);
      })
      .catch(() => {});

    fetch(`/api/links/${params.id}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(json.error || "Unable to load analytics.");
        } else {
          setData(json);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("Failed to fetch link analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id, router]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await fetchAnalytics();
    } catch {
      setError("Failed to fetch link analytics.");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleTogglePublicStats(nextVal: boolean) {
    if (!data) return;
    const res = await fetch(`/api/links/${data.link.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublicStats: nextVal }),
    });
    if (res.ok) {
      await handleRefresh();
    }
  }

  return (
    <AppShell user={user}>
      {loading ? (
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-4">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#14171C]" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-[#14171C]" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl bg-[#14171C]" />
        </div>
      ) : error || !data ? (
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <p className="text-xs text-rose-400">{error || "Analytics not found."}</p>
        </div>
      ) : (
        <AnalyticsView
          data={data}
          mode="owner"
          onRefresh={handleRefresh}
          refreshing={refreshing}
          onTogglePublicStats={handleTogglePublicStats}
        />
      )}
    </AppShell>
  );
}
