"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Pause,
  Pencil,
  Play,
  Plus,
  QrCode,
  Search,
  Trash2,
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

  const [showCreate, setShowCreate] = useState(false);
  const [editingLink, setEditingLink] = useState<DbLink | null>(null);
  const [formUrl, setFormUrl] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formExpiry, setFormExpiry] = useState("");
  const [formPublicStats, setFormPublicStats] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#DFDCD2] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8A867C]">
            Workspace · {userEmail}
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-[#141413] sm:text-5xl">
            {userName}
          </h1>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 bg-[#D9441E] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-[#BC3614] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          New Short Link
        </button>
      </div>

      {/* Continuous Hairline-Divided 4-Column KPI Strip */}
      <div className="mt-6 grid grid-cols-2 border border-[#DFDCD2] bg-white lg:grid-cols-4">
        <KpiCell index="01" label="Total Links" value={summary.totalLinks.toLocaleString()} />
        <KpiCell
          index="02"
          label="Total Clicks"
          value={summary.totalClicks.toLocaleString()}
          borderLeft
        />
        <KpiCell
          index="03"
          label="Active Links"
          value={summary.activeLinks.toLocaleString()}
          borderTopMobile
          borderLeftLg
        />
        <KpiCell
          index="04"
          label="Top Performing"
          value={summary.topLink ? `/${summary.topLink.slug}` : "—"}
          sub={summary.topLink ? `${summary.topLink.click_count} clicks` : "No clicks yet"}
          isMonoValue
          borderTopMobile
          borderLeft
        />
      </div>

      {/* Toolbar: Search + Editorial Filter Tabs */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A867C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by alias, title, or destination URL..."
            className="w-full border border-[#DFDCD2] bg-white py-2.5 pl-9 pr-4 font-mono text-xs text-[#141413] placeholder:text-[#8A867C] focus:border-[#141413] focus:outline-none"
          />
        </div>

        <div className="inline-flex border border-[#DFDCD2] bg-white p-1">
          {(["all", "active", "paused", "expired"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition cursor-pointer ${
                statusFilter === tab
                  ? "bg-[#141413] text-[#F6F4EE]"
                  : "text-[#5D5A52] hover:text-[#141413]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Links Ledger Sheet */}
      <div className="mt-5 border border-[#DFDCD2] bg-white">
        <div className="hidden lg:grid grid-cols-12 border-b border-[#DFDCD2] bg-[#FAF9F5] px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
          <div className="col-span-5">Link &amp; Destination</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2 text-right">Clicks</div>
          <div className="col-span-3 text-right">Controls</div>
        </div>

        {loading ? (
          <div className="divide-y divide-[#DFDCD2]">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 animate-pulse bg-[#FAF9F5]/60" />
            ))}
          </div>
        ) : links.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-2xl text-[#141413]">No matching links</p>
            <p className="mt-1 text-xs text-[#5D5A52]">
              Create a new short link or clear your active filter.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-5 inline-flex items-center gap-1.5 bg-[#D9441E] px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-[#BC3614] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Short Link
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#DFDCD2]">
            {links.map((link) => {
              const isExpired = Boolean(link.expires_at && new Date(link.expires_at).getTime() <= now);
              const shortUrl = origin ? `${origin}/${link.slug}` : `/${link.slug}`;

              const status = !link.is_active
                ? { text: "Paused", dot: "bg-[#9A6312]", cls: "text-[#9A6312] bg-[#FBF3E4]" }
                : isExpired
                  ? { text: "Expired", dot: "bg-[#B4232C]", cls: "text-[#B4232C] bg-[#FCECED]" }
                  : { text: "Active", dot: "bg-[#146C4B]", cls: "text-[#146C4B] bg-[#EAF4EF]" };

              return (
                <div
                  key={link.id}
                  className="grid grid-cols-1 gap-4 px-5 py-4 transition hover:bg-[#FAF9F5]/80 lg:grid-cols-12 lg:items-center"
                >
                  {/* Link & Destination */}
                  <div className="min-w-0 lg:col-span-5">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[#141413]">
                        {link.title || `/${link.slug}`}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <a
                        href={shortUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#D9441E] hover:underline underline-offset-4"
                      >
                        /{link.slug}
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                      <button
                        onClick={() => handleCopy(link)}
                        className="inline-flex items-center gap-1 border border-[#DFDCD2] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5D5A52] transition hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                      >
                        {copiedId === link.id ? (
                          <>
                            <Check className="h-2.5 w-2.5 text-[#146C4B]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-2.5 w-2.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-1 truncate font-mono text-[11px] text-[#8A867C]">
                      {link.original_url}
                    </p>
                  </div>

                  {/* Status */}
                  <div className="lg:col-span-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] ${status.cls}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                      {status.text}
                    </span>
                    {link.expires_at && !isExpired && (
                      <div className="mt-1 font-mono text-[10px] text-[#8A867C]">
                        Exp {new Date(link.expires_at).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  {/* Clicks */}
                  <div className="lg:col-span-2 lg:text-right">
                    <Link
                      href={`/links/${link.id}`}
                      className="inline-flex items-center gap-1.5 border border-[#DFDCD2] bg-[#FAF9F5] px-3 py-1.5 font-mono text-xs font-medium tabular-nums text-[#141413] transition hover:border-[#141413] hover:bg-white"
                    >
                      <span>{link.click_count}</span>
                      <span className="text-[#8A867C]">clicks</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#D9441E]" />
                    </Link>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center gap-1.5 lg:col-span-3 lg:justify-end">
                    <button
                      onClick={() => setQrLink(link)}
                      className="inline-flex items-center gap-1 border border-[#DFDCD2] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#141413] transition hover:border-[#141413] cursor-pointer"
                      title="Show QR Code"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      QR
                    </button>

                    <button
                      onClick={() => handleToggleActive(link)}
                      className="border border-[#DFDCD2] bg-white p-1.5 text-[#5D5A52] transition hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                      title={link.is_active ? "Pause link" : "Resume link"}
                    >
                      {link.is_active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>

                    <button
                      onClick={() => openEditModal(link)}
                      className="border border-[#DFDCD2] bg-white p-1.5 text-[#5D5A52] transition hover:border-[#141413] hover:text-[#141413] cursor-pointer"
                      title="Edit link"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={() => handleDelete(link)}
                      className="border border-[#DFDCD2] bg-white p-1.5 text-[#8A867C] transition hover:border-[#B4232C] hover:text-[#B4232C] cursor-pointer"
                      title="Delete link"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="w-full max-w-lg border border-[#141413] bg-[#F6F4EE] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#DFDCD2] pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A867C]">
                  {editingLink ? "Update Record" : "New Redirect"}
                </p>
                <h2 className="mt-1 font-display text-2xl text-[#141413]">
                  {editingLink ? `Edit /${editingLink.slug}` : "Create Short Link"}
                </h2>
              </div>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 text-[#5D5A52] hover:text-[#141413] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
                  Destination URL *
                </label>
                <input
                  type="text"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://example.com/your-long-url"
                  required
                  className="w-full border border-[#DFDCD2] bg-white px-3.5 py-2.5 font-mono text-xs text-[#141413] placeholder:text-[#A39E93] focus:border-[#141413] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
                    Label / Title
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Release Notes"
                    className="w-full border border-[#DFDCD2] bg-white px-3.5 py-2.5 text-xs text-[#141413] placeholder:text-[#A39E93] focus:border-[#141413] focus:outline-none"
                  />
                </div>

                {!editingLink && (
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
                      Custom Alias (optional)
                    </label>
                    <input
                      type="text"
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      placeholder="auto-generated"
                      className="w-full border border-[#DFDCD2] bg-white px-3.5 py-2.5 font-mono text-xs text-[#141413] placeholder:text-[#A39E93] focus:border-[#141413] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5D5A52]">
                  Expiration Date &amp; Time (optional)
                </label>
                <input
                  type="datetime-local"
                  value={formExpiry}
                  onChange={(e) => setFormExpiry(e.target.value)}
                  className="w-full border border-[#DFDCD2] bg-white px-3.5 py-2.5 font-mono text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-between border border-[#DFDCD2] bg-white px-3.5 py-3 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-[#141413]">Public Analytics Page</div>
                  <div className="font-mono text-[10px] text-[#8A867C]">
                    Share read-only telemetry at /stats/alias
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={formPublicStats}
                  onChange={(e) => setFormPublicStats(e.target.checked)}
                  className="h-4 w-4 accent-[#D9441E] cursor-pointer"
                />
              </label>

              {formError && (
                <div className="border border-[#B4232C]/25 bg-[#FCECED] px-3.5 py-2.5 font-mono text-xs text-[#B4232C]">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#DFDCD2] pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="border border-[#DFDCD2] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:border-[#141413] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#D9441E] px-5 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-[#BC3614] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : editingLink ? "Save Changes" : "Create Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

function KpiCell({
  index,
  label,
  value,
  sub,
  isMonoValue = false,
  borderLeft = false,
  borderLeftLg = false,
  borderTopMobile = false,
}: {
  index: string;
  label: string;
  value: string;
  sub?: string;
  isMonoValue?: boolean;
  borderLeft?: boolean;
  borderLeftLg?: boolean;
  borderTopMobile?: boolean;
}) {
  return (
    <div
      className={`p-5 ${borderLeft ? "border-l border-[#DFDCD2]" : ""} ${
        borderLeftLg ? "lg:border-l lg:border-[#DFDCD2]" : ""
      } ${borderTopMobile ? "border-t border-[#DFDCD2] lg:border-t-0" : ""}`}
    >
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
        <span className="text-[#8A867C]">{label}</span>
        <span className="text-[#D9441E]">{index}</span>
      </div>
      <div
        className={`mt-2.5 truncate tabular-nums text-[#141413] ${
          isMonoValue ? "font-mono text-lg font-semibold pt-1" : "font-display text-4xl leading-none"
        }`}
      >
        {value}
      </div>
      {sub && <p className="mt-1.5 font-mono text-[11px] text-[#8A867C]">{sub}</p>}
    </div>
  );
}
