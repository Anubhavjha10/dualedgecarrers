"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import PackageDetailsModal from "@/components/tests/PackageDetailsModal";
import EmptyState from "@/components/ui/EmptyState";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  buildStudentPortalTestLoginUrl,
  buildStudentPortalTestPurchaseUrl,
  buildStudentPortalUrl,
} from "@/lib/config/portal-links";
import {
  getCoursePackagesApi,
  getTestPapersApi,
  getTestSeriesApi,
  mapBackendCoursePackageToFrontend,
  mapBackendTestPaperToFrontend,
  mapBackendTestSeriesToFrontend,
} from "@/lib/services/platform-api";
import type {
  CoursePackage,
  TestPaper,
  TestSeriesBundle,
} from "@/lib/types/platform";
import type { PublicTestPackageItem } from "@/lib/utils/public-packages";

type TestsFilterTab =
  | "all"
  | "packages"
  | "series"
  | "free"
  | "paid";

const TYPE_TABS: Array<{ id: TestsFilterTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "packages", label: "Packages / Bundles" },
  { id: "series", label: "Test Series" },
  { id: "free", label: "Free Tests" },
  { id: "paid", label: "Paid Tests" },
];

type UnifiedCatalogCard =
  | {
      kind: "package";
      key: string;
      title: string;
      thumbnailUrl?: string;
      categoryLabel: string;
      mainCategory: string;
      examTags: string[];
      searchBlob: string;
      totalQuestions: number;
      totalMarks: number;
      durationLabel: string;
      price: number;
      originalPrice: number;
      isFree: boolean;
      testsCount: number;
      pkgItem: PublicTestPackageItem;
      purchased: boolean;
    }
  | {
      kind: "series";
      key: string;
      title: string;
      thumbnailUrl?: string;
      categoryLabel: string;
      mainCategory: string;
      examTags: string[];
      searchBlob: string;
      totalQuestions: number;
      totalMarks: number;
      durationLabel: string;
      price: number;
      originalPrice: number;
      isFree: boolean;
      testsCount: number;
      pkgItem: PublicTestPackageItem;
      purchased: boolean;
    }
  | {
      kind: "free" | "paid";
      key: string;
      title: string;
      thumbnailUrl?: string;
      categoryLabel: string;
      mainCategory: string;
      examTags: string[];
      searchBlob: string;
      totalQuestions: number;
      totalMarks: number;
      durationLabel: string;
      price: number;
      originalPrice: number;
      isFree: boolean;
      paper: TestPaper;
      unlocked: boolean;
      purchased: boolean;
    };

function deriveLinkedPaperStats(
  paperIds: string[],
  papersById: Map<string, TestPaper>,
  explicitExamCategory?: string
) {
  const uniqueIds = Array.from(new Set(paperIds.filter(Boolean)));
  const linkedPapers = uniqueIds
    .map((id) => papersById.get(id))
    .filter((p): p is TestPaper => Boolean(p));

  const examTags = Array.from(
    new Map(
      [...(explicitExamCategory ? [explicitExamCategory] : []), ...linkedPapers.map((p) => p.examCategory)]
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => [s.toLowerCase(), s])
    ).values()
  );

  const subjects = Array.from(
    new Map(
      linkedPapers
        .flatMap((p) => p.subject.split(","))
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => [s.toLowerCase(), s])
    ).values()
  );

  const totalQuestions = linkedPapers.reduce(
    (sum, p) => sum + (Number(p.totalQuestions) || 0),
    0
  );
  const totalMarks = linkedPapers.reduce(
    (sum, p) => sum + (Number(p.maxMarks) || 0),
    0
  );
  const totalMinutes = linkedPapers.reduce(
    (sum, p) => sum + (Number(p.durationMinutes) || 0),
    0
  );

  return {
    uniqueIds,
    linkedPapers,
    examTags,
    subjects,
    totalQuestions,
    totalMarks,
    totalMinutes,
  };
}

export default function PublicTestsCatalogPage() {
  const {
    currentUser,
    testPapers: contextPapers,
    testSeries: contextSeries,
    packages: contextPackages,
    isItemPurchased,
    isTestUnlocked,
  } = usePlatform();

  const [livePapers, setLivePapers] = useState<TestPaper[] | null>(null);
  const [liveSeries, setLiveSeries] = useState<TestSeriesBundle[] | null>(null);
  const [livePackages, setLivePackages] = useState<CoursePackage[] | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TestsFilterTab>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPackage, setSelectedPackage] =
    useState<PublicTestPackageItem | null>(null);

  const loadAllCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [pkgRes, seriesRes, papersRes] = await Promise.allSettled([
      getCoursePackagesApi(false),
      getTestSeriesApi(false),
      getTestPapersApi(false),
    ]);

    if (pkgRes.status === "fulfilled") {
      setLivePackages(pkgRes.value.map(mapBackendCoursePackageToFrontend));
    }
    if (seriesRes.status === "fulfilled") {
      setLiveSeries(seriesRes.value.map(mapBackendTestSeriesToFrontend));
    }
    if (papersRes.status === "fulfilled") {
      setLivePapers(papersRes.value.map(mapBackendTestPaperToFrontend));
    }

    if (
      pkgRes.status === "rejected" &&
      seriesRes.status === "rejected" &&
      papersRes.status === "rejected"
    ) {
      setError(
        papersRes.reason instanceof Error
          ? papersRes.reason.message
          : "Unable to load tests and bundles from the server right now."
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAllCatalog();
  }, [loadAllCatalog]);

  const effectivePapers = livePapers ?? contextPapers;
  const effectiveSeries = liveSeries ?? contextSeries;
  const effectivePackages = livePackages ?? contextPackages;

  const publishedPapers = useMemo(
    () => effectivePapers.filter((p) => p.isPublished && !p.isArchived),
    [effectivePapers]
  );

  const papersById = useMemo(
    () => new Map(publishedPapers.map((p) => [p.id, p])),
    [publishedPapers]
  );

  const seriesById = useMemo(
    () => new Map(effectiveSeries.map((s) => [s.id, s])),
    [effectiveSeries]
  );

  const allCards = useMemo<UnifiedCatalogCard[]>(() => {
    const cards: UnifiedCatalogCard[] = [];

    // 1. Packages / Bundles (CoursePackages)
    for (const pkg of effectivePackages) {
      if (!pkg.isPublished) continue;
      const seriesPaperIds = (pkg.includedTestSeriesIds ?? []).flatMap(
        (sid) => seriesById.get(sid)?.testPaperIds ?? []
      );
      const combinedIds = [
        ...(pkg.includedTestIds ?? []),
        ...seriesPaperIds,
      ];
      const stats = deriveLinkedPaperStats(
        combinedIds,
        papersById,
        pkg.examCategory
      );
      const categoryLabel =
        stats.examTags.length > 0
          ? `${pkg.category === "All" ? "Engineering & Medical" : pkg.category} · ${stats.examTags.join(", ")}`
          : pkg.category === "All"
            ? "Engineering & Medical"
            : pkg.category;

      const pkgItem: PublicTestPackageItem = {
        key: `package:${pkg.id}`,
        id: pkg.id,
        source: "package",
        title: pkg.title,
        category: pkg.category,
        examCategoryText: categoryLabel,
        examCategories: stats.examTags,
        description: pkg.description ?? "",
        includedPaperIds: stats.uniqueIds,
        includedPapers: stats.linkedPapers,
        totalTests: stats.uniqueIds.length,
        totalQuestions: stats.totalQuestions,
        subjects: stats.subjects,
        validity: pkg.duration?.trim() || undefined,
        features: pkg.features ?? [],
        originalPrice: pkg.originalPrice,
        discountedPrice: pkg.discountedPrice,
        isFeatured: Boolean(pkg.isFeatured),
      };

      cards.push({
        kind: "package",
        key: pkgItem.key,
        title: pkg.title,
        thumbnailUrl: pkg.thumbnailUrl?.trim() || undefined,
        categoryLabel,
        mainCategory: pkg.category,
        examTags: [
          pkg.category,
          ...stats.examTags.map((tag) => `${pkg.category} / ${tag}`),
          ...stats.examTags,
        ],
        searchBlob: `${pkg.title} ${categoryLabel} ${pkg.description} ${stats.subjects.join(" ")}`.toLowerCase(),
        totalQuestions: stats.totalQuestions,
        totalMarks: stats.totalMarks,
        durationLabel:
          pkg.duration?.trim() ||
          (stats.totalMinutes > 0 ? `${stats.totalMinutes} min` : "Flexible"),
        price: pkg.discountedPrice,
        originalPrice: pkg.originalPrice,
        isFree: pkg.discountedPrice === 0,
        testsCount: stats.uniqueIds.length,
        pkgItem,
        purchased: isItemPurchased("package", pkg.id, pkg.title),
      });
    }

    // 2. Test Series Bundles
    for (const bundle of effectiveSeries) {
      if (!bundle.isPublished) continue;
      const stats = deriveLinkedPaperStats(bundle.testPaperIds, papersById);
      const categoryLabel =
        stats.examTags.length > 0
          ? `${bundle.category} · ${stats.examTags.join(", ")}`
          : bundle.category;

      const pkgItem: PublicTestPackageItem = {
        key: `test_series:${bundle.id}`,
        id: bundle.id,
        source: "test_series",
        title: bundle.title,
        category: bundle.category,
        examCategoryText: categoryLabel,
        examCategories: stats.examTags,
        description: bundle.description ?? "",
        includedPaperIds: stats.uniqueIds,
        includedPapers: stats.linkedPapers,
        totalTests: stats.uniqueIds.length,
        totalQuestions: stats.totalQuestions,
        subjects: stats.subjects,
        features: [],
        originalPrice: bundle.originalPrice,
        discountedPrice: bundle.discountedPrice,
        isFeatured: stats.linkedPapers.some((p) => Boolean(p.isFeatured)),
      };

      cards.push({
        kind: "series",
        key: pkgItem.key,
        title: bundle.title,
        categoryLabel,
        mainCategory: bundle.category,
        examTags: [
          bundle.category,
          ...stats.examTags.map((tag) => `${bundle.category} / ${tag}`),
          ...stats.examTags,
        ],
        searchBlob: `${bundle.title} ${categoryLabel} ${bundle.description} ${stats.subjects.join(" ")}`.toLowerCase(),
        totalQuestions: stats.totalQuestions,
        totalMarks: stats.totalMarks,
        durationLabel:
          stats.totalMinutes > 0
            ? `${stats.totalMinutes} min`
            : `${stats.uniqueIds.length} Tests`,
        price: bundle.discountedPrice,
        originalPrice: bundle.originalPrice,
        isFree: bundle.discountedPrice === 0,
        testsCount: stats.uniqueIds.length,
        pkgItem,
        purchased: isItemPurchased("test_series", bundle.id, bundle.title),
      });
    }

    // 3. Free & Paid Individual Tests
    for (const paper of publishedPapers) {
      const isFreePaper = paper.isFree && Number(paper.price ?? 0) === 0;
      const categoryLabel = paper.examCategory?.trim()
        ? `${paper.mainCategory} · ${paper.examCategory.trim()}`
        : paper.mainCategory;
      const examTrack = paper.examCategory?.trim()
        ? `${paper.mainCategory} / ${paper.examCategory.trim()}`
        : paper.mainCategory;

      cards.push({
        kind: isFreePaper ? "free" : "paid",
        key: `paper:${paper.id}`,
        title: paper.title,
        categoryLabel,
        mainCategory: paper.mainCategory,
        examTags: [
          paper.mainCategory,
          examTrack,
          ...(paper.examCategory ? [paper.examCategory.trim()] : []),
        ],
        searchBlob: `${paper.title} ${categoryLabel} ${paper.subject} ${paper.difficulty}`.toLowerCase(),
        totalQuestions: paper.totalQuestions || paper.questionIds.length,
        totalMarks: paper.maxMarks,
        durationLabel: `${paper.durationMinutes} min`,
        price: isFreePaper ? 0 : Number(paper.price ?? 0),
        originalPrice: isFreePaper ? 0 : Number(paper.price ?? 0),
        isFree: isFreePaper,
        paper,
        unlocked: isFreePaper && isTestUnlocked(paper),
        purchased: !isFreePaper && isItemPurchased("test_paper", paper.id, paper.title),
      });
    }

    return cards;
  }, [
    effectivePackages,
    effectiveSeries,
    publishedPapers,
    papersById,
    seriesById,
    isItemPurchased,
    isTestUnlocked,
  ]);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const card of allCards) {
      for (const tag of card.examTags) {
        const clean = tag.trim();
        if (!clean || clean === "All") continue;
        if (!map.has(clean.toLowerCase())) {
          map.set(clean.toLowerCase(), clean);
        }
      }
    }
    return ["All", ...Array.from(map.values()).sort((a, b) => a.localeCompare(b))];
  }, [allCards]);

  const tabCounts = useMemo(
    () => ({
      all: allCards.length,
      packages: allCards.filter((c) => c.kind === "package").length,
      series: allCards.filter((c) => c.kind === "series").length,
      free: allCards.filter((c) => c.kind === "free").length,
      paid: allCards.filter((c) => c.kind === "paid").length,
    }),
    [allCards]
  );

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const catLower = categoryFilter.trim().toLowerCase();

    return allCards.filter((card) => {
      if (activeTab === "packages" && card.kind !== "package") return false;
      if (activeTab === "series" && card.kind !== "series") return false;
      if (activeTab === "free" && card.kind !== "free") return false;
      if (activeTab === "paid" && card.kind !== "paid") return false;

      if (
        categoryFilter !== "All" &&
        !card.examTags.some((t) => t.trim().toLowerCase() === catLower)
      ) {
        return false;
      }

      if (q && !card.searchBlob.includes(q)) {
        return false;
      }

      return true;
    });
  }, [allCards, activeTab, categoryFilter, searchQuery]);

  const hasActiveFilters =
    activeTab !== "all" ||
    categoryFilter !== "All" ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setActiveTab("all");
    setCategoryFilter("All");
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-[#F7FAFE]">
      {/* Page Header */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C6B7F]"
          >
            <Link href="/" className="text-[#0D5EF4] hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#0B1C39]">Tests</span>
          </nav>

          <div className="mt-2.5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D5EF4]">
                Exam Preparation Catalog
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0B1C39] tracking-tight">
                Tests, Packages &amp; Mock Series
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C6B7F] max-w-2xl leading-relaxed">
                Explore complete test bundles, structured test series, free
                diagnostic mocks, and full-syllabus practice exams.
              </p>
            </div>

            <Link
              href="/test-papers"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-4 py-2.5 rounded-xl transition-colors self-start lg:self-auto"
            >
              <span>Browse Sectioned View</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Filters & Catalog */}
      <section className="py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Filter Tabs + Category Dropdown + Search */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {TYPE_TABS.map((tab) => {
                const active = activeTab === tab.id;
                const count = tabCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                      active
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-[#F4F7FB] text-[#0B1C39] hover:bg-slate-200/75"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white text-[#5C6B7F]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#5C6B7F]">
                  <span>Category:</span>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="rounded-lg bg-[#F4F7FB] border border-slate-200 px-3 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline px-2 py-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>

              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search packages, series, or tests..."
                  className="w-full rounded-xl bg-[#F4F7FB] border border-slate-200 pl-9 pr-8 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1C39]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Content Grid */}
          {loading && allCards.length === 0 && !error ? (
            <div
              role="status"
              aria-live="polite"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 animate-pulse"
                >
                  <div className="h-3 w-28 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-12 w-full bg-slate-100 rounded-lg" />
                  <div className="h-10 w-full bg-slate-200 rounded-xl" />
                </div>
              ))}
            </div>
          ) : error && allCards.length === 0 ? (
            <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-xl mx-auto space-y-3">
              <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
              <h2 className="text-base font-bold text-[#0B1C39]">
                Unable to Load Tests &amp; Bundles
              </h2>
              <p className="text-xs sm:text-sm text-[#5C6B7F]">{error}</p>
              <button
                type="button"
                onClick={() => void loadAllCatalog()}
                className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-5 py-2.5 rounded-xl"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          ) : filteredCards.length === 0 ? (
            <EmptyState
              icon={Layers}
              title={
                allCards.length === 0
                  ? "No tests or packages available yet"
                  : "No tests match your current filters"
              }
              description={
                allCards.length === 0
                  ? "Published packages, test series, and mock tests will appear here automatically."
                  : "Try switching tabs, changing the category filter, or clearing your search query."
              }
              action={
                hasActiveFilters
                  ? { label: "Reset All Filters", onClick: resetFilters }
                  : undefined
              }
            />
          ) : (
            <StaggerContainer
              key={`${activeTab}-${categoryFilter}-${filteredCards.length}`}
              immediate
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredCards.map((card) => {
                const badgeType =
                  card.kind === "package"
                    ? "Package"
                    : card.kind === "series"
                      ? "Test Series"
                      : card.kind === "free"
                        ? "Free Test"
                        : "Paid Test";

                return (
                  <StaggerItem key={card.key}>
                    <article className="bg-white rounded-2xl border border-slate-200/95 hover:border-[#0D5EF4]/50 shadow-[0_3px_14px_rgba(11,28,57,0.04)] hover:shadow-[0_12px_30px_rgba(13,94,244,0.08)] transition-all duration-200 flex flex-col justify-between overflow-hidden h-full">
                      {card.thumbnailUrl && (
                        <div className="relative h-40 w-full bg-[#EFF7FF] border-b border-slate-100 overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={card.thumbnailUrl}
                            alt={card.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-5 sm:p-6 flex-1 flex flex-col">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
                            {card.categoryLabel}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border shrink-0 ${
                              card.isFree
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : card.kind === "package" ||
                                    card.kind === "series"
                                  ? "bg-[#EFF7FF] text-[#0D5EF4] border-blue-200"
                                  : "bg-[#0B1C39] text-white border-[#0B1C39]"
                            }`}
                          >
                            {card.isFree ? "Free" : `₹${card.price}`}
                          </span>
                        </div>

                        <div className="mb-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                            {badgeType}
                            {"testsCount" in card
                              ? ` · ${card.testsCount} ${card.testsCount === 1 ? "Test" : "Tests"}`
                              : ""}
                          </span>
                        </div>

                        <h2 className="text-base sm:text-lg font-bold text-[#0B1C39] leading-snug line-clamp-2">
                          {card.title}
                        </h2>

                        <div className="mt-auto pt-5">
                          <div className="grid grid-cols-3 divide-x divide-slate-200/80 border-y border-slate-100 py-2.5 text-left">
                            <div className="pr-2">
                              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#0B1C39]">
                                <FileText className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0" />
                                <span>{card.totalQuestions}</span>
                              </div>
                              <span className="block text-[11px] font-medium text-[#5C6B7F] mt-0.5">
                                Questions
                              </span>
                            </div>

                            <div className="px-2.5">
                              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#0B1C39]">
                                <Award className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0" />
                                <span>{card.totalMarks}</span>
                              </div>
                              <span className="block text-[11px] font-medium text-[#5C6B7F] mt-0.5">
                                Total Marks
                              </span>
                            </div>

                            <div className="pl-2.5">
                              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#0B1C39] truncate">
                                <Clock className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0" />
                                <span className="truncate">
                                  {card.durationLabel}
                                </span>
                              </div>
                              <span className="block text-[11px] font-medium text-[#5C6B7F] mt-0.5">
                                Duration
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card Footer CTA */}
                      <div className="px-5 sm:px-6 pb-5 pt-3.5 bg-[#FAFBFD] border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-base sm:text-lg font-extrabold text-[#0B1C39]">
                            {card.isFree
                              ? "Free"
                              : `₹${card.price.toLocaleString("en-IN")}`}
                          </span>
                          {card.originalPrice > card.price && (
                            <span className="text-xs text-slate-400 line-through">
                              ₹{card.originalPrice.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>

                        {card.kind === "package" || card.kind === "series" ? (
                          <button
                            type="button"
                            onClick={() => setSelectedPackage(card.pkgItem)}
                            className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
                          >
                            <span>View Package</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : card.kind === "free" ? (
                          !currentUser ? (
                            <a
                              href={buildStudentPortalTestLoginUrl(card.paper)}
                              className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
                            >
                              <span>Start Free Test</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <Link
                              href={
                                card.unlocked
                                  ? `/test-papers/${card.paper.slug}`
                                  : `/test-papers/${card.paper.slug}?enroll=1`
                              }
                              className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
                            >
                              {card.unlocked && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-blue-100" />
                              )}
                              <span>Start Free Test</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )
                        ) : card.purchased ? (
                          <a
                            href={buildStudentPortalUrl("/student/my-tests")}
                            className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Attempt Test</span>
                          </a>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/test-papers/${card.paper.slug}`}
                              className="text-xs font-bold text-[#0D5EF4] hover:underline px-2 py-1"
                            >
                              Details
                            </Link>
                            <a
                              href={buildStudentPortalTestPurchaseUrl(
                                card.paper
                              )}
                              className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
                            >
                              <span>Buy Now</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    </article>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          )}
        </div>
      </section>

      <PackageDetailsModal
        pkg={selectedPackage}
        purchased={Boolean(
          selectedPackage &&
            isItemPurchased(
              selectedPackage.source,
              selectedPackage.id,
              selectedPackage.title
            )
        )}
        isAdminSession={currentUser?.role === "admin"}
        onClose={() => setSelectedPackage(null)}
      />
    </div>
  );
}
