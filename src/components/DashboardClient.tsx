"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Link2,
  MousePointerClick,
  Pause,
  Pencil,
  Play,
  Plus,
  QrCode,
  Search,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import type { DbLink } from "@/lib/db";
import { useOrigin } from "@/lib/use-origin";
import { QrCodeModal } from "./QrCodeModal";

interface DashboardSummary {
  totalLinks: number;
  totalClicks: number;
  activeLinks: number;
  topLink: DbLink | null;
}

export function DashboardClient({ userName, userEmail }: { userName: string; userEmail: string }) {
  const origin = useOrigin();
  const [now] = useState(() => Date.now());
  const [links, setLinks] = useState<DbLink[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({
    totalLinks: 0,
    totalClicks: 0,
    activeLinks: 0,
    topLink: null,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused" | "expired">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create / Edit Modal State
  const [showCreate, setShowCreate] = useState(false);
  const [editingLink, setEditingLink] = useState<DbLink | null>(null);
  const [formUrl, setFormUrl] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formExpiry, setFormExpiry] = useState("");
  const [formPublicStats, setFormPublicStats] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // QR Modal State
  const [qrLink, setQrLink] = useState<DbLink | null>(null);

  const fetchLinks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await fetch(`/api/links?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLinks(data.links);
        setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLinks();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchLinks]);

  function openCreateModal() {
    setEditingLink(null);
    setFormUrl("");
    setFormTitle("");
    setFormSlug("");
    setFormExpiry("");
    setFormPublicStats(true);
    setFormError(null);
    setShowCreate(true);
  }

  function openEditModal(link: DbLink) {
    setEditingLink(link);
    setFormUrl(link.original_url);
    setFormTitle(link.title || "");
    setFormSlug(link.slug);
    setFormExpiry(link.expires_at ? new Date(link.expires_at).toISOString().slice(0, 16) : "");
    setFormPublicStats(link.is_public_stats);
    setFormError(null);
    setShowCreate(true);
  }

  async function handleSaveLink(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (editingLink) {
        const res = await fetch(`/api/links/${editingLink.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: formUrl,
            title: formTitle,
            expiresAt: formExpiry ? new Date(formExpiry).toISOString() : null,
            isPublicStats: formPublicStats,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || "Could not update link.");
          return;
        }
      } else {
        const res = await fetch("/api/links", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: formUrl,
            title: formTitle || undefined,
            slug: formSlug.trim() || undefined,
            expiresAt: formExpiry ? new Date(formExpiry).toISOString() : null,
            isPublicStats: formPublicStats,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || "Could not create link.");
          return;
        }
      }

      setShowCreate(false);
      await fetchLinks();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(link: DbLink) {
    const res = await fetch(`/api/links/${link.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !link.is_active }),
    });
    if (res.ok) {
      await fetchLinks();
    }
  }

  async function handleDelete(link: DbLink) {
    const confirmed = window.confirm(
      `Delete "/${link.slug}" and all of its click analytics permanently?`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/links/${link.id}`, { method: "DELETE" });
    if (res.ok) {
      await fetchLinks();
    }
  }

  async function handleCopy(link: DbLink) {
    const shortUrl = origin ? `${origin}/${link.slug}` : `/${link.slug}`;
    await navigator.clipboard.writeText(shortUrl);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {userName}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Signed in as <span className="font-mono text-zinc-300">{userEmail}</span>
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Short Link
        </button>
      </div>

      {/* KPI Row */}
      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Total Links"
          value={summary.totalLinks.toLocaleString()}
          icon={<Link2 className="h-4 w-4 text-indigo-400" />}
        />
        <SummaryCard
          label="Total Clicks"
          value={summary.totalClicks.toLocaleString()}
          icon={<MousePointerClick className="h-4 w-4 text-emerald-400" />}
        />
        <SummaryCard
          label="Active Links"
          value={summary.activeLinks.toLocaleString()}
          icon={<Play className="h-4 w-4 text-sky-400" />}
        />
        <SummaryCard
          label="Top Performing"
          value={summary.topLink ? `/${summary.topLink.slug}` : "—"}
          sub={summary.topLink ? `${summary.topLink.click_count} clicks` : "Create your first link"}
          icon={<TrendingUp className="h-4 w-4 text-violet-400" />}
        />
      </div>

      {/* Search & Filters */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by alias, title, or destination URL..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
          {(["all", "active", "paused", "expired"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition cursor-pointer ${
                statusFilter === tab
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Links List */}
      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl border border-zinc-900 bg-zinc-950"
              />
            ))}
          </div>
        ) : links.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-12 text-center">
            <Link2 className="mx-auto h-8 w-8 text-zinc-600" />
            <h3 className="mt-3 text-sm font-semibold text-white">No links found</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Create a new short link or adjust your search filter.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Short Link
            </button>
          </div>
        ) : (
          links.map((link) => {
            const isExpired = Boolean(link.expires_at && new Date(link.expires_at).getTime() <= now);
            const shortUrl = origin ? `${origin}/${link.slug}` : `/${link.slug}`;

            const badge = !link.is_active
              ? { text: "Paused", cls: "border-amber-500/30 bg-amber-500/10 text-amber-300" }
              : isExpired
                ? { text: "Expired", cls: "border-rose-500/30 bg-rose-500/10 text-rose-300" }
                : { text: "Active", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" };

            return (
              <div
                key={link.id}
                className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-4 sm:p-5 transition hover:border-zinc-700"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-white truncate max-w-xs sm:max-w-md">
                        {link.title || `/${link.slug}`}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                        {badge.text}
                      </span>
                      {link.expires_at && !isExpired && (
                        <span className="text-[11px] text-zinc-500">
                          Expires {new Date(link.expires_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <a
                        href={shortUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono font-medium text-indigo-400 hover:text-indigo-300"
                      >
                        {shortUrl}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        onClick={() => handleCopy(link)}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
                      >
                        {copiedId === link.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <p className="mt-1.5 truncate text-xs text-zinc-500">{link.original_url}</p>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/links/${link.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      {link.click_count} clicks
                    </Link>

                    <button
                      onClick={() => setQrLink(link)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white cursor-pointer"
                      title="Show QR Code"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      QR
                    </button>

                    <button
                      onClick={() => handleToggleActive(link)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white cursor-pointer"
                      title={link.is_active ? "Pause link" : "Resume link"}
                    >
                      {link.is_active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      onClick={() => openEditModal(link)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white cursor-pointer"
                      title="Edit link"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={() => handleDelete(link)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                      title="Delete link"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create / Edit Link Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                {editingLink ? `Edit /${editingLink.slug}` : "Create Short Link"}
              </h2>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Destination URL *
                </label>
                <input
                  type="text"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://example.com/your-long-url"
                  required
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Label / Title
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="My Portfolio Site"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {!editingLink && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Custom Alias (optional)
                    </label>
                    <input
                      type="text"
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder="auto-generated"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Expiration Date &amp; Time (optional)
                </label>
                <input
                  type="datetime-local"
                  value={formExpiry}
                  onChange={(e) => setFormExpiry(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-zinc-200">Public Analytics Page</div>
                  <div className="text-[11px] text-zinc-500">
                    Allow anyone with /stats/alias to view live click stats
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={formPublicStats}
                  onChange={(e) => setFormPublicStats(e.target.checked)}
                  className="h-4 w-4 accent-indigo-500 cursor-pointer"
                />
              </label>

              {formError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-500 px-5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : editingLink ? "Save Changes" : "Create Short Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {qrLink && (
        <QrCodeModal
          open={Boolean(qrLink)}
          onClose={() => setQrLink(null)}
          shortUrl={origin ? `${origin}/${qrLink.slug}` : `/${qrLink.slug}`}
          slug={qrLink.slug}
          title={qrLink.title}
        />
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-400">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900">
          {icon}
        </span>
      </div>
      <div className="mt-3 truncate text-2xl font-semibold tracking-tight text-white">{value}</div>
      {sub && <p className="mt-1 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}
