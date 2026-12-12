"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Loader2,
  PauseCircle,
  Percent,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Tag,
  TicketPercent,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { Coupon } from "@/lib/types/platform";

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function getTodayIso(): string {
  return new Date().toISOString().split("T")[0];
}

function getDaysRemaining(expiryDate: string, todayIso: string): number {
  const exp = new Date(`${expiryDate}T00:00:00`).getTime();
  const today = new Date(`${todayIso}T00:00:00`).getTime();
  if (Number.isNaN(exp) || Number.isNaN(today)) return 0;
  return Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
}

function generatePromoCode(discount: number): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `EDGE${discount}-${suffix}`;
}

function createEmptyCoupon(): Coupon {
  return {
    id: `cpn-${Date.now()}`,
    code: "",
    discountPercent: 15,
    description: "",
    isActive: true,
    expiryDate: addDaysIso(90),
  };
}

export default function AdminCouponsPage() {
  const {
    coupons,
    orders,
    upsertCouponAsync,
    toggleCouponStatusAsync,
    deleteCouponAsync,
  } = usePlatform();

  const [todayIso, setTodayIso] = useState("2026-12-12");
  useEffect(() => {
    setTodayIso(getTodayIso());
  }, []);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "paused" | "expired"
  >("all");
  const [sortBy, setSortBy] = useState<"default" | "discount" | "expiry">(
    "default"
  );

  // Modal state
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [saving, setSaving] = useState(false);

  // Row / Card interactive states
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!editing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditing(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editing]);

  const usageCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of orders) {
      if (!o.couponCode || o.status === "Failed") continue;
      const key = o.couponCode.trim().toUpperCase();
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [orders]);

  const stats = useMemo(() => {
    let active = 0;
    let paused = 0;
    let expired = 0;
    for (const c of coupons) {
      const isExp = Boolean(c.expiryDate && c.expiryDate < todayIso);
      if (isExp) expired += 1;
      else if (c.isActive) active += 1;
      else paused += 1;
    }
    return {
      total: coupons.length,
      active,
      paused,
      expired,
    };
  }, [coupons, todayIso]);

  const filteredCoupons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = coupons.filter((c) => {
      const isExpired = Boolean(c.expiryDate && c.expiryDate < todayIso);
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "expired" && isExpired) ||
        (statusFilter === "active" && c.isActive && !isExpired) ||
        (statusFilter === "paused" && !c.isActive && !isExpired);
      const matchSearch =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });

    if (sortBy === "discount") {
      return [...list].sort((a, b) => b.discountPercent - a.discountPercent);
    }
    if (sortBy === "expiry") {
      return [...list].sort((a, b) =>
        (a.expiryDate || "").localeCompare(b.expiryDate || "")
      );
    }
    return list;
  }, [coupons, searchQuery, statusFilter, sortBy, todayIso]);

  const openModal = (coupon?: Coupon) => {
    setConfirmDeleteId(null);
    setEditing(coupon ? { ...coupon } : createEmptyCoupon());
  };

  const handleCopyCode = async (coupon: Coupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopiedId(coupon.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === coupon.id ? null : prev));
      }, 1500);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const normalizedCode = editing.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    if (!normalizedCode) {
      setBanner({
        type: "error",
        text: "Please enter a valid alphanumeric Coupon Code.",
      });
      return;
    }
    if (!editing.expiryDate) {
      setBanner({
        type: "error",
        text: "Please select an expiry date for the coupon.",
      });
      return;
    }

    setSaving(true);
    setBanner(null);

    try {
      const saved = await upsertCouponAsync({
        ...editing,
        code: normalizedCode,
        discountPercent: Math.min(90, Math.max(1, editing.discountPercent || 10)),
        description:
          editing.description.trim() ||
          `${editing.discountPercent}% promotional discount`,
      });
      setEditing(null);
      setBanner({
        type: "success",
        text: `Coupon "${saved.code}" (${saved.discountPercent}% OFF) saved successfully.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to save coupon right now.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (coupon: Coupon) => {
    setTogglingId(coupon.id);
    setBanner(null);
    try {
      const updated = await toggleCouponStatusAsync(coupon.id, !coupon.isActive);
      setBanner({
        type: "success",
        text: `Coupon "${updated.code}" is now ${updated.isActive ? "Active" : "Paused"}.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to update coupon status.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteCoupon = async (coupon: Coupon) => {
    setDeletingId(coupon.id);
    setBanner(null);
    try {
      await deleteCouponAsync(coupon.id);
      setConfirmDeleteId(null);
      if (editing?.id === coupon.id) setEditing(null);
      setBanner({
        type: "success",
        text: `Coupon "${coupon.code}" deleted.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to delete coupon. You can pause it instead.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const isEditingExisting = Boolean(
    editing && coupons.some((c) => c.id === editing.id)
  );

  return (
    <AdminShell
      title="Coupons & Promo Codes"
      subtitle="Create discount campaigns, set expiry schedules, generate promo codes, and manage checkout redemptions."
    >
      <div className="space-y-6">
        {/* Top Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#5C6B7F]">
            Active promo codes are automatically validated on{" "}
            <strong className="text-[#0B1C39]">/checkout</strong>.
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </div>

        {/* 4 Live KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Total Coupons</span>
              <TicketPercent className="w-4 h-4 text-[#0D5EF4]" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#0B1C39]">
              {stats.total}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Active &amp; Valid</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-emerald-700">
              {stats.active}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Paused</span>
              <PauseCircle className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-amber-700">
              {stats.paused}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Expired</span>
              <Calendar className="w-4 h-4 text-rose-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-rose-600">
              {stats.expired}
            </div>
          </div>
        </div>

        {/* Search, Filter Pills & Sort */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "All", count: stats.total },
                { id: "active", label: "Active", count: stats.active },
                { id: "paused", label: "Paused", count: stats.paused },
                { id: "expired", label: "Expired", count: stats.expired },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
                    active
                      ? "bg-[#0D5EF4] text-white"
                      : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-[#5C6B7F]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "default" | "discount" | "expiry")
              }
              className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39]"
            >
              <option value="default">Sort: Latest Added</option>
              <option value="discount">Sort: Highest Discount</option>
              <option value="expiry">Sort: Expiring Soon</option>
            </select>

            <div className="relative flex-1 sm:w-64 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code or offer..."
                className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-9 pr-4 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Status Banner */}
        {banner && (
          <div
            className={`rounded-2xl border px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              banner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2">
              {banner.type === "error" ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="p-1 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Coupon Ticket Grid */}
        {filteredCoupons.length === 0 ? (
          <EmptyState
            icon={Tag}
            title={
              coupons.length === 0
                ? "No discount coupons created yet"
                : "No coupons match your filters"
            }
            description={
              coupons.length === 0
                ? 'Click "Create Coupon" above to launch your first student discount promo code.'
                : "Try resetting your search query or switching status filter pills."
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCoupons.map((c) => {
              const isExpired = Boolean(c.expiryDate && c.expiryDate < todayIso);
              const daysLeft = c.expiryDate
                ? getDaysRemaining(c.expiryDate, todayIso)
                : null;
              const usedCount = usageCounts[c.code.toUpperCase()] || 0;
              const isConfirming = confirmDeleteId === c.id;
              const isDeleting = deletingId === c.id;
              const isToggling = togglingId === c.id;

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                >
                  {/* Top Status Accent Strip */}
                  <div
                    className={`h-1.5 w-full ${
                      isExpired
                        ? "bg-rose-500"
                        : c.isActive
                          ? "bg-emerald-500"
                          : "bg-amber-400"
                    }`}
                  />

                  <div className="p-5 space-y-4">
                    {/* Code + Discount Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 font-mono text-sm sm:text-base font-extrabold tracking-wider px-3 py-1.5 rounded-xl bg-[#F3F6FA] border border-dashed border-[#0D5EF4]/40 text-[#0B1C39] truncate">
                          <Tag className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0" />
                          <span className="truncate">{c.code}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(c)}
                          title="Copy coupon code"
                          className="p-2 rounded-xl bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] transition-colors shrink-0"
                        >
                          {copiedId === c.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <span className="inline-flex items-center gap-0.5 text-xs font-extrabold px-3 py-1 rounded-full bg-[#0D5EF4] text-white shrink-0">
                        {c.discountPercent}% OFF
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-xs sm:text-sm text-[#5C6B7F] line-clamp-2 min-h-[2.25rem]">
                      {c.description || `${c.discountPercent}% discount code`}
                    </p>

                    {/* Meta Pills */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold pt-1">
                      <span
                        className={`px-2.5 py-1 rounded-full ${
                          isExpired
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : c.isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {isExpired
                          ? "Expired"
                          : c.isActive
                            ? "Active"
                            : "Paused"}
                      </span>

                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[#5C6B7F]">
                        <Calendar className="w-3 h-3" />
                        <span>
                          {c.expiryDate}
                          {!isExpired &&
                            daysLeft !== null &&
                            daysLeft <= 14 &&
                            ` (${daysLeft}d left)`}
                        </span>
                      </span>

                      <span className="px-2.5 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                        {usedCount} Used
                      </span>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-5 py-3.5 bg-[#FAFCFF] border-t border-slate-100 flex items-center justify-between gap-2">
                    {isConfirming ? (
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-rose-700">
                          Delete {c.code}?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteCoupon(c)}
                            className="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
                          >
                            {isDeleting ? "Deleting..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 rounded-full bg-slate-200 text-[#0B1C39] text-xs font-bold"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => void handleToggleStatus(c)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors disabled:opacity-60 ${
                            c.isActive
                              ? "bg-amber-50 hover:bg-amber-100 text-amber-800"
                              : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {isToggling ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : c.isActive ? (
                            <PauseCircle className="w-3.5 h-3.5" />
                          ) : (
                            <PlayCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{c.isActive ? "Pause" : "Activate"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openModal(c)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(c.id)}
                          title={`Delete ${c.code}`}
                          className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Coupon Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveModal}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  {isEditingExisting ? "Edit Promo Coupon" : "Create New Coupon"}
                </h3>
                <p className="text-xs text-[#5C6B7F]">
                  Configure promo code, percentage discount, validity date, and live status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto overscroll-contain clean-scrollbar space-y-5">
              {/* Live Ticket Preview */}
              <div className="rounded-2xl bg-gradient-to-r from-[#041F2F] to-[#0B3550] text-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-200">
                    <Sparkles className="w-3 h-3" />
                    <span>Live Checkout Preview</span>
                  </div>
                  <div className="font-mono text-lg font-extrabold tracking-wider">
                    {editing.code.trim().toUpperCase() || "YOURCODE"}
                  </div>
                  <p className="text-xs text-slate-300">
                    {editing.description.trim() ||
                      `${editing.discountPercent}% promotional discount on checkout`}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3.5 py-1.5 rounded-xl bg-[#0D5EF4] text-white text-sm font-extrabold">
                    {editing.discountPercent}% OFF
                  </span>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Valid till {editing.expiryDate || "—"}
                  </div>
                </div>
              </div>

              {/* Coupon Code + Auto Generator */}
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                  Coupon Code *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={editing.code}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                      })
                    }
                    placeholder="e.g., MERIT20 or EARLYEDGE15"
                    className="flex-1 rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-mono font-bold uppercase text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        code: generatePromoCode(editing.discountPercent || 15),
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold shrink-0 transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Generate</span>
                  </button>
                </div>
              </div>

              {/* Discount % Slider + Presets */}
              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-bold text-[#5C6B7F] flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-[#0D5EF4]" />
                    <span>Discount Percentage *</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={editing.discountPercent}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          discountPercent: Math.min(
                            90,
                            Math.max(1, Number(e.target.value) || 1)
                          ),
                        })
                      }
                      className="w-20 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-sm font-extrabold text-[#0B1C39] text-center"
                    />
                    <span className="text-xs font-bold text-[#5C6B7F]">%</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={5}
                  max={90}
                  step={5}
                  value={editing.discountPercent}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      discountPercent: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#0D5EF4] cursor-pointer"
                />

                <div className="flex flex-wrap gap-1.5">
                  {[10, 15, 20, 25, 30, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setEditing({ ...editing, discountPercent: pct })
                      }
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                        editing.discountPercent === pct
                          ? "bg-[#0D5EF4] text-white"
                          : "bg-white border border-slate-200 text-[#0B1C39] hover:border-[#0D5EF4]"
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Expiry Date + Quick Presets */}
              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#5C6B7F] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#0D5EF4]" />
                    <span>Expiry Date *</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={editing.expiryDate}
                    onChange={(e) =>
                      setEditing({ ...editing, expiryDate: e.target.value })
                    }
                    className="rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "+7 Days", days: 7 },
                    { label: "+1 Month", days: 30 },
                    { label: "+3 Months", days: 90 },
                    { label: "+1 Year", days: 365 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          expiryDate: addDaysIso(preset.days),
                        })
                      }
                      className="px-3 py-1 rounded-full bg-white border border-slate-200 hover:border-[#0D5EF4] text-xs font-semibold text-[#0B1C39]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Offer Description & Status */}
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                  Offer Description
                </label>
                <input
                  type="text"
                  value={editing.description}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  placeholder="e.g., Flat 20% off on JEE Main & NEET Mock Series"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-between gap-3 rounded-xl bg-[#FAFCFF] border border-slate-200 px-4 py-3 cursor-pointer">
                <div>
                  <span className="block text-xs sm:text-sm font-bold text-[#0B1C39]">
                    Activate Coupon Immediately
                  </span>
                  <span className="block text-[11px] text-[#5C6B7F]">
                    Students can apply active coupons right away on checkout.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(e) =>
                    setEditing({ ...editing, isActive: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0D5EF4]"
                />
              </label>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-[#FAFCFF] border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                {isEditingExisting &&
                  (confirmDeleteId === editing.id ? (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deletingId === editing.id}
                        onClick={() => void handleDeleteCoupon(editing)}
                        className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
                      >
                        {deletingId === editing.id
                          ? "Deleting..."
                          : "Confirm Delete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2 rounded-full bg-slate-200 text-xs font-bold text-[#0B1C39]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editing.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  ))}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-[#0B1C39]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs font-bold shadow-sm"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{saving ? "Saving..." : "Save Coupon"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
