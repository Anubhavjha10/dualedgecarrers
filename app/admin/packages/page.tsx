"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  Edit3,
  FileQuestion,
  ImageIcon,
  IndianRupee,
  Layers,
  ListChecks,
  Package,
  PackagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { CourseMainCategory, CoursePackage } from "@/lib/types/platform";

const DURATION_PRESETS = ["1 Month", "3 Months", "6 Months", "1 Year", "Lifetime"];

const FEATURE_SUGGESTIONS = [
  "Latest Exam Pattern Mock Tests",
  "Instant Solutions & Explanations",
  "Performance & Accuracy Analytics",
  "Sectional + Full-Length Papers",
  "Unlimited Re-Attempts",
];

type TestFilterTab = "All" | "Engineering" | "Medical" | "Other" | "Selected";

export default function AdminPackagesPage() {
  const {
    packages,
    testPapers,
    testSeries,
    testCategories,
    upsertPackage,
    deletePackage,
  } = usePlatform();
  const [editing, setEditing] = useState<CoursePackage | null>(null);
  const [deletingPkg, setDeletingPkg] = useState<CoursePackage | null>(null);
  const [testSearch, setTestSearch] = useState("");
  const [testFilter, setTestFilter] = useState<TestFilterTab>("All");
  const [newFeature, setNewFeature] = useState("");
  const [formError, setFormError] = useState("");

  const isEditingExisting = Boolean(
    editing && packages.some((p) => p.id === editing.id)
  );

  useEffect(() => {
    if (!editing && !deletingPkg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditing(null);
        setDeletingPkg(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editing, deletingPkg]);

  const openModal = (pkg?: CoursePackage) => {
    setTestSearch("");
    setTestFilter("All");
    setNewFeature("");
    setFormError("");
    setEditing(
      pkg
        ? {
            ...pkg,
            examCategory: pkg.examCategory ?? "",
            includedTestIds: [...(pkg.includedTestIds ?? [])],
            includedTestSeriesIds: [...(pkg.includedTestSeriesIds ?? [])],
            features: [...(pkg.features ?? [])],
            expiryDate: pkg.expiryDate ?? "",
            thumbnailUrl: pkg.thumbnailUrl ?? "",
          }
        : {
            id: `pkg-${Date.now()}`,
            title: "",
            category: "Engineering",
            examCategory: "",
            description: "",
            includedTestIds: [],
            includedTestSeriesIds: [],
            features: [],
            duration: "6 Months",
            expiryDate: "",
            thumbnailUrl: "",
            originalPrice: 1499,
            discountedPrice: 999,
            isFeatured: true,
            isPublished: true,
          }
    );
  };

  const toggleTestId = (testId: string) => {
    if (!editing) return;
    const exists = editing.includedTestIds.includes(testId);
    setEditing({
      ...editing,
      includedTestIds: exists
        ? editing.includedTestIds.filter((id) => id !== testId)
        : [...editing.includedTestIds, testId],
    });
  };

  const toggleTestSeriesId = (seriesId: string) => {
    if (!editing) return;
    const current = editing.includedTestSeriesIds ?? [];
    const exists = current.includes(seriesId);
    setEditing({
      ...editing,
      includedTestSeriesIds: exists
        ? current.filter((id) => id !== seriesId)
        : [...current, seriesId],
    });
  };

  const addFeature = (raw?: string) => {
    if (!editing) return;
    const value = (raw ?? newFeature).trim();
    if (!value) return;
    const current = editing.features ?? [];
    if (current.some((f) => f.toLowerCase() === value.toLowerCase())) {
      setNewFeature("");
      return;
    }
    setEditing({ ...editing, features: [...current, value] });
    setNewFeature("");
  };

  const removeFeature = (index: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      features: (editing.features ?? []).filter((_, i) => i !== index),
    });
  };

  const examCategoryOptions = useMemo(() => {
    if (!editing) return [];
    const pool =
      editing.category === "All"
        ? [
            ...testCategories.Engineering,
            ...testCategories.Medical,
            ...testCategories.Other,
          ]
        : testCategories[editing.category] || [];
    const merged = editing.examCategory?.trim()
      ? [...pool, editing.examCategory.trim()]
      : pool;
    return Array.from(
      new Map(merged.filter(Boolean).map((c) => [c.toLowerCase(), c])).values()
    );
  }, [editing, testCategories]);

  const filteredTests = useMemo(() => {
    const q = testSearch.trim().toLowerCase();
    const selectedSet = new Set(editing?.includedTestIds ?? []);
    return testPapers.filter((t) => {
      const matchesTab =
        testFilter === "All"
          ? true
          : testFilter === "Selected"
            ? selectedSet.has(t.id)
            : t.mainCategory === testFilter;
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.examCategory.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [testPapers, testSearch, testFilter, editing?.includedTestIds]);

  const selectedTestsValue = useMemo(() => {
    if (!editing) return 0;
    const selectedSet = new Set(editing.includedTestIds);
    return testPapers
      .filter((t) => selectedSet.has(t.id))
      .reduce((sum, t) => sum + (t.isFree ? 0 : Number(t.price ?? 0)), 0);
  }, [editing, testPapers]);

  const discountPercent = useMemo(() => {
    if (!editing || editing.originalPrice <= 0) return 0;
    if (editing.discountedPrice >= editing.originalPrice) return 0;
    return Math.round(
      ((editing.originalPrice - editing.discountedPrice) /
        editing.originalPrice) *
        100
    );
  }, [editing]);

  const handleSelectFiltered = () => {
    if (!editing || filteredTests.length === 0) return;
    const merged = new Set([
      ...editing.includedTestIds,
      ...filteredTests.map((t) => t.id),
    ]);
    setEditing({ ...editing, includedTestIds: Array.from(merged) });
  };

  const handleClearSelected = () => {
    if (!editing) return;
    setEditing({ ...editing, includedTestIds: [] });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      setFormError("Please enter a package title.");
      return;
    }
    if (editing.originalPrice < 0 || editing.discountedPrice < 0) {
      setFormError("Prices cannot be negative.");
      return;
    }
    if (
      editing.originalPrice > 0 &&
      editing.discountedPrice > editing.originalPrice
    ) {
      setFormError("Discounted price cannot be greater than original price.");
      return;
    }
    setFormError("");
    upsertPackage({
      ...editing,
      title: editing.title.trim(),
      examCategory: editing.examCategory?.trim() || "",
      duration: editing.duration.trim() || "6 Months",
      expiryDate: editing.expiryDate?.trim() || "",
      thumbnailUrl: editing.thumbnailUrl?.trim() || "",
      features: (editing.features ?? []).map((f) => f.trim()).filter(Boolean),
      includedTestSeriesIds: editing.includedTestSeriesIds ?? [],
      description: editing.description.trim(),
    });
    setEditing(null);
  };

  return (
    <AdminShell
      title="Packages & Bundles"
      subtitle="Create test paper & mock test bundles with combo discounts."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <p className="text-sm text-[#5C6B7F]">
            Active Packages:{" "}
            <strong className="text-[#0B1C39]">{packages.length}</strong>
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full shadow-sm transition-colors"
          >
            <PackagePlus className="w-4 h-4" />
            <span>Add Package</span>
          </button>
        </div>

        {packages.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No packages or bundles created yet"
            description="Create a combo package bundling mock tests and test papers at a discounted price."
            action={{ label: "Add Package", onClick: () => openModal() }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {packages.map((pkg) => {
              const savePct =
                pkg.originalPrice > pkg.discountedPrice && pkg.originalPrice > 0
                  ? Math.round(
                      ((pkg.originalPrice - pkg.discountedPrice) /
                        pkg.originalPrice) *
                        100
                    )
                  : 0;
              return (
                <div
                  key={pkg.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-4 hover:border-[#0D5EF4]/35 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                          {pkg.category}
                          {pkg.examCategory ? ` • ${pkg.examCategory}` : ""} •{" "}
                          {pkg.duration}
                        </span>
                        {pkg.isFeatured && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            <Sparkles className="w-3 h-3" />
                            <span>Featured</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openModal(pkg)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-3 py-1.5 rounded-full transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPkg(pkg)}
                          aria-label={`Delete ${pkg.title}`}
                          className="inline-flex items-center justify-center text-rose-600 bg-rose-50 hover:bg-rose-100 p-1.5 rounded-full transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#0B1C39]">
                      {pkg.title}
                    </h3>
                    {pkg.description && (
                      <p className="mt-1.5 text-xs sm:text-sm text-[#5C6B7F] line-clamp-2">
                        {pkg.description}
                      </p>
                    )}
                    <p className="mt-3 text-xs font-semibold text-[#5C6B7F]">
                      Includes{" "}
                      <strong className="text-[#0B1C39]">
                        {pkg.includedTestIds.length}
                      </strong>{" "}
                      test paper{pkg.includedTestIds.length === 1 ? "" : "s"}
                      {(pkg.includedTestSeriesIds?.length ?? 0) > 0 && (
                        <>
                          {" "}
                          •{" "}
                          <strong className="text-[#0B1C39]">
                            {pkg.includedTestSeriesIds.length}
                          </strong>{" "}
                          series
                        </>
                      )}
                      {pkg.expiryDate && (
                        <>
                          {" "}
                          • Expires{" "}
                          <strong className="text-[#0B1C39]">
                            {pkg.expiryDate}
                          </strong>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-extrabold text-[#0B1C39]">
                        ₹{pkg.discountedPrice.toLocaleString("en-IN")}
                      </span>
                      {pkg.originalPrice > pkg.discountedPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          ₹{pkg.originalPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                      {savePct > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {savePct}% OFF
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        pkg.isPublished
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {pkg.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Package Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            {/* Fixed Header */}
            <div className="shrink-0 px-6 py-4 border-b border-slate-100 bg-[#FAFCFF] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                  <PackagePlus className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-[#0B1C39] truncate">
                    {isEditingExisting ? "Edit Package" : "Create New Package"}
                  </h3>
                  <p className="text-xs text-[#5C6B7F] truncate">
                    Bundle mock tests together with discounted pricing and visibility controls.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="p-2 rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-[#0B1C39] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain clean-scrollbar p-6 space-y-6">
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-700">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Section 1: Basic Details */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                    Package Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., JEE Main 2027 Complete Mock Test Bundle"
                    value={editing.title}
                    onChange={(e) => {
                      setFormError("");
                      setEditing({ ...editing, title: e.target.value });
                    }}
                    className="w-full rounded-xl bg-[#F8FAFC] border border-slate-200 px-4 py-2.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15 transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                      Category
                    </label>
                    <select
                      value={editing.category}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          category: e.target.value as CourseMainCategory | "All",
                          examCategory: "",
                        })
                      }
                      className="w-full rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15"
                    >
                      <option value="Engineering">Engineering</option>
                      <option value="Medical">Medical</option>
                      <option value="Other">Other</option>
                      <option value="All">All</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                      Sub-Category / Exam Tag
                    </label>
                    <select
                      value={editing.examCategory ?? ""}
                      onChange={(e) =>
                        setEditing({ ...editing, examCategory: e.target.value })
                      }
                      className="w-full rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15"
                    >
                      <option value="">None / General</option>
                      {examCategoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                      Validity / Duration
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., 6 Months"
                      value={editing.duration}
                      onChange={(e) =>
                        setEditing({ ...editing, duration: e.target.value })
                      }
                      className="w-full rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {DURATION_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setEditing({ ...editing, duration: preset })
                          }
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                            editing.duration === preset
                              ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                              : "bg-white border-slate-200 text-[#5C6B7F] hover:border-slate-300"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0B1C39] mb-1.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#0D5EF4]" />
                      <span>Expiry Date (Optional)</span>
                    </label>
                    <input
                      type="date"
                      value={editing.expiryDate ?? ""}
                      onChange={(e) =>
                        setEditing({ ...editing, expiryDate: e.target.value })
                      }
                      className="w-full rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15"
                    />
                    <p className="mt-1.5 text-[11px] text-[#5C6B7F]">
                      Optional fixed validity end date (e.g. exam day).
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B1C39] mb-1.5 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#0D5EF4]" />
                    <span>Thumbnail URL (Optional)</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="url"
                      placeholder="https://example.com/package-banner.jpg"
                      value={editing.thumbnailUrl ?? ""}
                      onChange={(e) =>
                        setEditing({ ...editing, thumbnailUrl: e.target.value })
                      }
                      className="flex-1 rounded-xl bg-[#F8FAFC] border border-slate-200 px-4 py-2.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15"
                    />
                    {editing.thumbnailUrl?.trim() && (
                      <img
                        src={editing.thumbnailUrl.trim()}
                        alt="Thumbnail preview"
                        className="w-16 h-10 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Briefly describe what students get in this bundle..."
                    value={editing.description}
                    onChange={(e) =>
                      setEditing({ ...editing, description: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F8FAFC] border border-slate-200 px-4 py-2.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/15 resize-none"
                  />
                </div>
              </div>

              {/* Section 2: Pricing Card */}
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                    <IndianRupee className="w-3.5 h-3.5 text-[#0D5EF4]" />
                    <span>Pricing</span>
                  </div>
                  {selectedTestsValue > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          originalPrice: selectedTestsValue,
                        })
                      }
                      className="text-[11px] font-bold text-[#0D5EF4] hover:underline"
                    >
                      Tests value: ₹{selectedTestsValue.toLocaleString("en-IN")} (Use as MRP)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C6B7F] mb-1">
                      Original Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editing.originalPrice}
                      onChange={(e) => {
                        setFormError("");
                        setEditing({
                          ...editing,
                          originalPrice: Math.max(0, Number(e.target.value) || 0),
                        });
                      }}
                      className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5C6B7F] mb-1">
                      Discounted Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editing.discountedPrice}
                      onChange={(e) => {
                        setFormError("");
                        setEditing({
                          ...editing,
                          discountedPrice: Math.max(0, Number(e.target.value) || 0),
                        });
                      }}
                      className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                    />
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2 flex items-center justify-between gap-2 h-[42px]">
                    <span className="text-xs font-semibold text-[#5C6B7F]">
                      Savings
                    </span>
                    {discountPercent > 0 ? (
                      <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        {discountPercent}% OFF (₹
                        {(
                          editing.originalPrice - editing.discountedPrice
                        ).toLocaleString("en-IN")}
                        )
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">
                        No discount
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Highlights / Feature Bullets */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-[#0D5EF4]" />
                  <span className="text-xs sm:text-sm font-bold text-[#0B1C39]">
                    Highlights / Feature Bullets
                  </span>
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                    {(editing.features ?? []).length}
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addFeature();
                      }
                    }}
                    placeholder="e.g., 10 Full-Length Mock Tests with Solutions"
                    className="flex-1 rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addFeature()}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold shrink-0 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FEATURE_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addFeature(s)}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[#5C6B7F] hover:border-[#0D5EF4] hover:text-[#0D5EF4] transition-colors"
                    >
                      + {s}
                    </button>
                  ))}
                </div>

                {(editing.features ?? []).length > 0 && (
                  <ul className="space-y-1.5">
                    {(editing.features ?? []).map((feat, idx) => (
                      <li
                        key={`${feat}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm"
                      >
                        <span className="flex items-center gap-2 text-[#0B1C39] font-medium min-w-0">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFeature(idx)}
                          aria-label={`Remove ${feat}`}
                          className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Section 4: Included Test Series Bundles */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#0D5EF4]" />
                  <span className="text-xs sm:text-sm font-bold text-[#0B1C39]">
                    Included Test Series Bundles
                  </span>
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                    {(editing.includedTestSeriesIds ?? []).length} selected
                  </span>
                </div>

                {testSeries.length === 0 ? (
                  <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-slate-200 px-4 py-3 text-xs text-[#5C6B7F]">
                    No Test Series bundles created yet. Create one under Tests &amp; Series to attach it here.
                  </div>
                ) : (
                  <div className="max-h-40 overflow-y-auto clean-scrollbar rounded-2xl border border-slate-200 bg-[#FAFCFF] divide-y divide-slate-100">
                    {testSeries.map((series) => {
                      const checked = (
                        editing.includedTestSeriesIds ?? []
                      ).includes(series.id);
                      return (
                        <label
                          key={series.id}
                          className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors ${
                            checked ? "bg-[#EFF7FF]/75" : "hover:bg-white"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTestSeriesId(series.id)}
                            className="sr-only"
                          />
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? "bg-[#0D5EF4] border-[#0D5EF4] text-white"
                                : "bg-white border-slate-300"
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-[#0B1C39] truncate">
                              {series.title}
                            </p>
                            <p className="text-[11px] text-[#5C6B7F]">
                              {series.category} • {series.testPaperIds.length} test(s)
                            </p>
                          </div>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white shrink-0">
                            ₹{series.discountedPrice.toLocaleString("en-IN")}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section 5: Searchable Test Papers Picker */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileQuestion className="w-4 h-4 text-[#0D5EF4]" />
                    <span className="text-xs sm:text-sm font-bold text-[#0B1C39]">
                      Included Test Papers
                    </span>
                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                      {editing.includedTestIds.length} selected
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    {filteredTests.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSelectFiltered}
                        className="text-[#0D5EF4] hover:underline"
                      >
                        Select visible ({filteredTests.length})
                      </button>
                    )}
                    {editing.includedTestIds.length > 0 && (
                      <>
                        <span className="text-slate-300">•</span>
                        <button
                          type="button"
                          onClick={handleClearSelected}
                          className="text-rose-600 hover:underline"
                        >
                          Clear all
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Search + Filter Pills */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={testSearch}
                      onChange={(e) => setTestSearch(e.target.value)}
                      placeholder="Search tests by title, exam, or subject..."
                      className="w-full rounded-xl bg-[#F8FAFC] border border-slate-200 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        "All",
                        "Engineering",
                        "Medical",
                        "Other",
                        "Selected",
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTestFilter(tab)}
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-full border transition-colors ${
                          testFilter === tab
                            ? "bg-[#0D5EF4] border-[#0D5EF4] text-white"
                            : "bg-white border-slate-200 text-[#5C6B7F] hover:border-slate-300"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scrollable Test List */}
                <div className="max-h-56 overflow-y-auto clean-scrollbar rounded-2xl border border-slate-200 bg-[#FAFCFF] divide-y divide-slate-100">
                  {filteredTests.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#5C6B7F]">
                      No test papers match your current search or filter.
                    </div>
                  ) : (
                    filteredTests.map((t) => {
                      const checked = editing.includedTestIds.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors ${
                            checked
                              ? "bg-[#EFF7FF]/75"
                              : "hover:bg-white"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTestId(t.id)}
                            className="sr-only"
                          />
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? "bg-[#0D5EF4] border-[#0D5EF4] text-white"
                                : "bg-white border-slate-300"
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-[#0B1C39] truncate">
                              {t.title}
                            </p>
                            <p className="text-[11px] text-[#5C6B7F] truncate">
                              {t.mainCategory}
                              {t.examCategory ? ` • ${t.examCategory}` : ""} •{" "}
                              {t.totalQuestions} Qs • {t.durationMinutes} min
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                              t.isFree
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-900 text-white"
                            }`}
                          >
                            {t.isFree ? "Free" : `₹${t.price}`}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Section 4: Visibility Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 cursor-pointer transition-colors ${
                    editing.isPublished
                      ? "bg-emerald-50/60 border-emerald-200"
                      : "bg-[#F8FAFC] border-slate-200"
                  }`}
                >
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#0B1C39]">
                      Published
                    </p>
                    <p className="text-[11px] text-[#5C6B7F]">
                      Visible to students for purchase
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={editing.isPublished}
                    onChange={(e) =>
                      setEditing({ ...editing, isPublished: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-600 shrink-0"
                  />
                </label>

                <label
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 cursor-pointer transition-colors ${
                    editing.isFeatured
                      ? "bg-amber-50/60 border-amber-200"
                      : "bg-[#F8FAFC] border-slate-200"
                  }`}
                >
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#0B1C39]">
                      Featured
                    </p>
                    <p className="text-[11px] text-[#5C6B7F]">
                      Highlight this bundle on the portal
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={editing.isFeatured}
                    onChange={(e) =>
                      setEditing({ ...editing, isFeatured: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500 shrink-0"
                  />
                </label>
              </div>
            </div>

            {/* Fixed Footer */}
            <div className="shrink-0 px-6 py-4 border-t border-slate-100 bg-[#FAFCFF] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5C6B7F]">
                {editing.includedTestIds.length} test paper
                {editing.includedTestIds.length === 1 ? "" : "s"} •{" "}
                <strong className="text-[#0B1C39]">
                  ₹{editing.discountedPrice.toLocaleString("en-IN")}
                </strong>
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                >
                  {isEditingExisting ? "Update Package" : "Save Package"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete Package Confirmation Modal */}
      {deletingPkg && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setDeletingPkg(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  Delete Package?
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                  Are you sure you want to delete{" "}
                  <strong className="text-[#0B1C39]">
                    {deletingPkg.title}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeletingPkg(null)}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePackage(deletingPkg.id);
                  setDeletingPkg(null);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Package</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
