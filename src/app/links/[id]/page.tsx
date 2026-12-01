"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { AnalyticsView } from "@/components/AnalyticsView";
import type { LinkAnalyticsPayload } from "@/lib/analytics";

export default function LinkAnalyticsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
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
    <div className="min-h-screen flex flex-col bg-[#F6F4EE]">
      <Navbar />
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-4">
            <div className="h-10 w-64 animate-pulse bg-[#EFECE4]" />
            <div className="h-28 animate-pulse bg-white border border-[#DFDCD2]" />
            <div className="h-72 animate-pulse bg-white border border-[#DFDCD2]" />
          </div>
        ) : error || !data ? (
          <div className="mx-auto max-w-lg px-4 py-20 text-center">
            <p className="font-mono text-xs text-[#B4232C]">{error || "Analytics not found."}</p>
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
      </main>
      <footer className="border-t border-[#DFDCD2] bg-[#F6F4EE]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-[#8A867C] sm:px-6">
          <span>LinkPulse · Built by Wojciech Kozłowski</span>
          <span className="font-mono text-[11px]">PostgreSQL Live</span>
        </div>
      </footer>
    </div>
  );
}
