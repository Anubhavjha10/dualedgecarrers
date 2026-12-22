"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  Lock,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import TestPaperCard from "@/components/tests/TestPaperCard";
import TestSeriesPackageCard, {
  derivePackageMetadata,
} from "@/components/tests/TestSeriesPackageCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import { usePlatform } from "@/lib/context/PlatformContext";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";
import {
  getTestPapersApi,
  getTestSeriesApi,
  mapBackendTestPaperToFrontend,
  mapBackendTestSeriesToFrontend,
} from "@/lib/services/platform-api";
import type { TestPaper, TestSeriesBundle } from "@/lib/types/platform";

const MAIN_FILTERS = ["All", "Engineering", "Medical", "Other"] as const;
const INITIAL_TEST_PREVIEW_LIMIT = 6;

function SectionSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`grid grid-cols-1 md:grid-cols-2 ${
        count === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"
      } gap-5 sm:gap-6`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 animate-pulse"
        >
          <div className="h-3 w-28 bg-slate-200 rounded" />
          <div className="h-5 w-3/4 bg-slate-200 rounded" />
          <div className="h-3 w-full bg-slate-100 rounded" />
          <div className="h-12 w-full bg-slate-100 rounded-lg" />
          <div className="h-10 w-full bg-slate-200 rounded-xl" />
        </div>
      ))}
    </div>
  );
}

function SectionErrorBanner({
  title,
  message,
  retrying,
  onRetry,
}: {
  title: string;
  message: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-xl mx-auto space-y-3">
      <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h3 className="text-base font-bold text-[#0B1C39]">{title}</h3>
      <p className="text-xs sm:text-sm text-[#5C6B7F]">{message}</p>
      <button
        type="button"
        disabled={retrying}
        onClick={onRetry}
        className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-55 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition-colors"
      >
        <RefreshCw className={`w-4 h-4 ${retrying ? "animate-spin" : ""}`} />
        <span>{retrying ? "Retrying..." : "Retry"}</span>
      </button>
    </div>
  );
}

export default function TestPapersPage() {
  const {
    currentUser,
    testPapers: contextPapers,
    testCategories,
    testSeries: contextSeries,
    isItemPurchased,
  } = usePlatform();
  const isAdminSession = currentUser?.role === "admin";

  // Dedicated live catalog state so loading, empty, and error states are tracked cleanly
  const [livePapers, setLivePapers] = useState<TestPaper[] | null>(null);
  const [liveSeries, setLiveSeries] = useState<TestSeriesBundle[] | null>(null);
  const [papersLoading, setPapersLoading] = useState(true);
  const [seriesLoading, setSeriesLoading] = useState(true);
  const [papersError, setPapersError] = useState<string | null>(null);
  const [seriesError, setSeriesError] = useState<string | null>(null);

  // Package filter & modal state
  const [bundleStreamFilter, setBundleStreamFilter] = useState<
    "All" | "Engineering" | "Medical"
  >("All");
  const [selectedBundle, setSelectedBundle] =
    useState<TestSeriesBundle | null>(null);

  // Mock tests filter state
  const [mainFilter, setMainFilter] =
    useState<(typeof MAIN_FILTERS)[number]>("All");
  const [subFilter, setSubFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllFree, setShowAllFree] = useState(false);
  const [showAllPaid, setShowAllPaid] = useState(false);

  const loadCatalog = useCallback(async () => {
    setSeriesLoading(true);
    setPapersLoading(true);
    setSeriesError(null);
    setPapersError(null);

    const [seriesRes, papersRes] = await Promise.allSettled([
      getTestSeriesApi(false),
      getTestPapersApi(false),
    ]);

    if (seriesRes.status === "fulfilled") {
      setLiveSeries(seriesRes.value.map(mapBackendTestSeriesToFrontend));
      setSeriesError(null);
    } else {
      setSeriesError(
        seriesRes.reason instanceof Error
          ? seriesRes.reason.message
          : "Unable to load test series packages right now."
      );
    }
    setSeriesLoading(false);

    if (papersRes.status === "fulfilled") {
      setLivePapers(papersRes.value.map(mapBackendTestPaperToFrontend));
      setPapersError(null);
    } else {
      setPapersError(
        papersRes.reason instanceof Error
          ? papersRes.reason.message
          : "Unable to load mock test papers right now."
      );
    }
    setPapersLoading(false);
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!selectedBundle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedBundle(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedBundle]);

  const effectivePapers = livePapers ?? contextPapers;
  const effectiveSeries = liveSeries ?? contextSeries;

  const publishedTests = useMemo(
    () => effectivePapers.filter((t) => t.isPublished && !t.isArchived),
    [effectivePapers]
  );

  const papersById = useMemo(
    () => new Map(publishedTests.map((p) => [p.id, p])),
    [publishedTests]
  );

  const publishedBundles = useMemo(
    () => effectiveSeries.filter((b) => b.isPublished),
    [effectiveSeries]
  );

  const hasMultipleBundleStreams = useMemo(() => {
    const streams = new Set(publishedBundles.map((b) => b.category));
    return streams.has("Engineering") && streams.has("Medical");
  }, [publishedBundles]);

  const filteredBundles = useMemo(() => {
    if (bundleStreamFilter === "All") return publishedBundles;
    return publishedBundles.filter((b) => b.category === bundleStreamFilter);
  }, [publishedBundles, bundleStreamFilter]);

  // Identify at most one data-justified Recommended package (admin-featured paper or top savings among 2+ bundles)
  const recommendedBundleId = useMemo(() => {
    if (publishedBundles.length === 0) return null;
    const withFeaturedPaper = publishedBundles.find((b) =>
      b.testPaperIds.some((id) => papersById.get(id)?.isFeatured)
    );
    if (withFeaturedPaper) return withFeaturedPaper.id;

    if (publishedBundles.length < 2) return null;
    let bestId: string | null = null;
    let bestPct = 0;
    for (const b of publishedBundles) {
      if (b.originalPrice > b.discountedPrice && b.originalPrice > 0) {
        const pct = Math.round(
          ((b.originalPrice - b.discountedPrice) / b.originalPrice) * 100
        );
        if (pct >= 15 && pct > bestPct) {
          bestPct = pct;
          bestId = b.id;
        }
      }
    }
    return bestId;
  }, [publishedBundles, papersById]);

  const allFreeTests = useMemo(
    () =>
      publishedTests.filter((t) => t.isFree && Number(t.price ?? 0) === 0),
    [publishedTests]
  );

  const allPaidTests = useMemo(
    () => publishedTests.filter((t) => !t.isFree || Number(t.price ?? 0) > 0),
    [publishedTests]
  );

  const subCategoryOptions = useMemo(() => {
    if (mainFilter === "All") return [];
    const fromTests = publishedTests
      .filter((t) => t.mainCategory === mainFilter && t.examCategory.trim())
      .map((t) => t.examCategory.trim());
    const merged = [...fromTests, ...(testCategories[mainFilter] || [])];
    return Array.from(
      new Map(merged.filter(Boolean).map((c) => [c.toLowerCase(), c])).values()
    );
  }, [mainFilter, publishedTests, testCategories]);

  const matchesActiveFilters = useCallback(
    (t: TestPaper) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesMain = mainFilter === "All" || t.mainCategory === mainFilter;
      const matchesSub =
        subFilter === "All" ||
        t.examCategory.trim().toLowerCase() === subFilter.trim().toLowerCase();
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.examCategory.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q);
      return matchesMain && matchesSub && matchesSearch;
    },
    [mainFilter, subFilter, searchQuery]
  );

  const filteredFreeTests = useMemo(
    () => allFreeTests.filter(matchesActiveFilters),
    [allFreeTests, matchesActiveFilters]
  );

  const filteredPaidTests = useMemo(
    () => allPaidTests.filter(matchesActiveFilters),
    [allPaidTests, matchesActiveFilters]
  );

  const visibleFreeTests = showAllFree
    ? filteredFreeTests
    : filteredFreeTests.slice(0, INITIAL_TEST_PREVIEW_LIMIT);

  const visiblePaidTests = showAllPaid
    ? filteredPaidTests
    : filteredPaidTests.slice(0, INITIAL_TEST_PREVIEW_LIMIT);

  const hasActiveFilters =
    mainFilter !== "All" || subFilter !== "All" || searchQuery.trim() !== "";

  const resetFilters = () => {
    setMainFilter("All");
    setSubFilter("All");
    setSearchQuery("");
  };

  const selectedBundlePapers = useMemo(() => {
    if (!selectedBundle) return [];
    return selectedBundle.testPaperIds
      .map((id) => papersById.get(id))
      .filter((p): p is TestPaper => Boolean(p));
  }, [selectedBundle, papersById]);

  const selectedBundleMeta = useMemo(() => {
    if (!selectedBundle) return null;
    return derivePackageMetadata(selectedBundle, papersById);
  }, [selectedBundle, papersById]);

  const isSeriesLoadingInitial =
    seriesLoading && publishedBundles.length === 0 && !seriesError;
  const isPapersLoadingInitial =
    papersLoading && publishedTests.length === 0 && !papersError;

  return (
    <div className="min-h-screen bg-[#F7FAFE]">
      {/* Restrained Page Header */}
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
            <span className="text-[#0B1C39]">Test &amp; Series</span>
          </nav>

          <div className="mt-2.5 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1C39] tracking-tight">
                Test Series &amp; Online Mock Examinations
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C6B7F] max-w-2xl leading-relaxed">
                Timed computer-based practice tests, structured exam bundles, and
                detailed performance evaluation for Engineering &amp; Medical
                aspirants.
              </p>
            </div>

            {/* Clean Quick-Jump Summary */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href="#explore-test-series"
                className="inline-flex items-center gap-2 rounded-xl bg-[#EFF7FF] border border-blue-200/80 px-3.5 py-2 text-xs font-bold text-[#0D5EF4] hover:bg-blue-100/70 transition-colors"
              >
                <span>Test Series</span>
                <span className="px-1.5 py-0.5 rounded bg-white text-[#0B1C39] text-[11px]">
                  {publishedBundles.length}
                </span>
              </a>
              <a
                href="#free-mock-tests"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F7FAFE] border border-slate-200 px-3.5 py-2 text-xs font-bold text-[#0B1C39] hover:border-[#0D5EF4]/40 transition-colors"
              >
                <span>Free Mocks</span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px]">
                  {allFreeTests.length}
                </span>
              </a>
              <a
                href="#paid-mock-tests"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F7FAFE] border border-slate-200 px-3.5 py-2 text-xs font-bold text-[#0B1C39] hover:border-[#0D5EF4]/40 transition-colors"
              >
                <span>Paid Mocks</span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px]">
                  {allPaidTests.length}
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1 (PRIMARY): EXPLORE OUR TEST SERIES */}
      <section
        id="explore-test-series"
        className="bg-white py-10 sm:py-14 border-b border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D5EF4]">
                Test Series Packages
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0B1C39] tracking-tight">
                Explore Our Test Series
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#5C6B7F]">
                Structured practice. Smarter preparation. Better results.
              </p>
            </div>

            {hasMultipleBundleStreams && (
              <div className="inline-flex rounded-xl bg-[#F4F7FB] p-1 border border-slate-200/80 self-start md:self-auto">
                {(["All", "Engineering", "Medical"] as const).map((stream) => (
                  <button
                    key={stream}
                    type="button"
                    onClick={() => setBundleStreamFilter(stream)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      bundleStreamFilter === stream
                        ? "bg-white text-[#0D5EF4] shadow-xs"
                        : "text-[#5C6B7F] hover:text-[#0B1C39]"
                    }`}
                  >
                    {stream === "All" ? "All Streams" : stream}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isSeriesLoadingInitial ? (
            <SectionSkeletonGrid count={3} />
          ) : seriesError && publishedBundles.length === 0 ? (
            <SectionErrorBanner
              title="Unable to Load Test Series Packages"
              message={seriesError}
              retrying={seriesLoading}
              onRetry={() => void loadCatalog()}
            />
          ) : filteredBundles.length === 0 ? (
            <EmptyState
              compact
              icon={Layers}
              title={
                publishedBundles.length === 0
                  ? "No test series packages published yet"
                  : `No ${bundleStreamFilter} test series packages published yet`
              }
              description="Published multi-test bundles from Test & Series Studio will appear here automatically."
              action={
                bundleStreamFilter !== "All"
                  ? {
                      label: "Show All Packages",
                      onClick: () => setBundleStreamFilter("All"),
                    }
                  : undefined
              }
            />
          ) : (
            <StaggerContainer
              key={`bundles-${bundleStreamFilter}-${filteredBundles.length}`}
              immediate
              className={`grid grid-cols-1 md:grid-cols-2 ${
                filteredBundles.length >= 3
                  ? "lg:grid-cols-3"
                  : "lg:grid-cols-2"
              } gap-6`}
            >
              {filteredBundles.map((bundle) => {
                const meta = derivePackageMetadata(bundle, papersById);
                const purchased = isItemPurchased(
                  "test_series",
                  bundle.id,
                  bundle.title
                );
                return (
                  <StaggerItem key={bundle.id}>
                    <TestSeriesPackageCard
                      bundle={bundle}
                      meta={meta}
                      badgeLabel={
                        bundle.id === recommendedBundleId
                          ? "Recommended"
                          : undefined
                      }
                      purchased={purchased}
                      onExplore={setSelectedBundle}
                    />
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* FILTER BAR FOR INDIVIDUAL MOCK TESTS */}
      <section className="bg-[#F7FAFE] pt-8 sm:pt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div className="flex flex-wrap items-center gap-2">
                {MAIN_FILTERS.map((cat) => {
                  const count =
                    cat === "All"
                      ? publishedTests.length
                      : publishedTests.filter((t) => t.mainCategory === cat)
                          .length;
                  const active = mainFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setMainFilter(cat);
                        setSubFilter("All");
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                        active
                          ? "bg-[#0D5EF4] text-white"
                          : "bg-[#F4F7FB] text-[#0B1C39] hover:bg-slate-200/70"
                      }`}
                    >
                      <span>{cat === "All" ? "All Exams" : cat}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded ${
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

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-72 sm:flex-initial">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search test title, exam, or subject..."
                    className="w-full rounded-lg bg-[#F4F7FB] border border-slate-200 pl-9 pr-8 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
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

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline px-1.5 py-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {subCategoryOptions.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F] mr-1">
                  Exam Track:
                </span>
                <button
                  type="button"
                  onClick={() => setSubFilter("All")}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                    subFilter === "All"
                      ? "bg-[#EFF7FF] text-[#0D5EF4] border border-[#0D5EF4]/40"
                      : "bg-slate-100 text-[#5C6B7F] hover:bg-slate-200"
                  }`}
                >
                  All {mainFilter}
                </button>
                {subCategoryOptions.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubFilter(sub)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      subFilter.toLowerCase() === sub.toLowerCase()
                        ? "bg-[#EFF7FF] text-[#0D5EF4] border border-[#0D5EF4]/40"
                        : "bg-slate-100 text-[#5C6B7F] hover:bg-slate-200"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: FREE MOCK TESTS */}
      <section id="free-mock-tests" className="bg-[#F7FAFE] py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D5EF4]">
                Diagnostic Practice
              </p>
              <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0B1C39]">
                Free Mock Tests
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F]">
                Experience our timed CBT interface and instant evaluation at zero
                cost.
              </p>
            </div>

            {filteredFreeTests.length > 0 && (
              <div className="flex items-center gap-3">
                {filteredFreeTests.length > INITIAL_TEST_PREVIEW_LIMIT ? (
                  <button
                    type="button"
                    onClick={() => setShowAllFree((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
                  >
                    <span>
                      {showAllFree
                        ? "Show Fewer"
                        : `View All (${filteredFreeTests.length})`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
                  >
                    <span>View All ({allFreeTests.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <a
                    href="#free-mock-tests"
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
                  >
                    <span>View All ({filteredFreeTests.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {isPapersLoadingInitial ? (
            <SectionSkeletonGrid count={3} />
          ) : papersError && publishedTests.length === 0 ? (
            <SectionErrorBanner
              title="Unable to Load Free Mock Tests"
              message={papersError}
              retrying={papersLoading}
              onRetry={() => void loadCatalog()}
            />
          ) : filteredFreeTests.length === 0 ? (
            <EmptyState
              compact
              icon={FileText}
              title={
                allFreeTests.length === 0
                  ? "No free mock tests available right now"
                  : "No free mock tests match your filters"
              }
              description={
                allFreeTests.length === 0
                  ? "Published free diagnostic tests will appear here once added."
                  : "Try clearing your search query or switching the exam category filter."
              }
              action={
                hasActiveFilters
                  ? { label: "Reset Filters", onClick: resetFilters }
                  : undefined
              }
            />
          ) : (
            <StaggerContainer
              key={`free-${mainFilter}-${subFilter}-${showAllFree}`}
              immediate
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
            >
              {visibleFreeTests.map((test) => (
                <StaggerItem key={test.id}>
                  <TestPaperCard test={test} variant="free" />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* SECTION 3: PAID MOCK TESTS */}
      <section
        id="paid-mock-tests"
        className="bg-white py-10 sm:py-14 border-t border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D5EF4]">
                Individual Exam Papers
              </p>
              <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#0B1C39]">
                Paid Mock Tests
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F]">
                Exam-level full-syllabus mock papers with detailed analytics and
                step-by-step solutions.
              </p>
            </div>

            {filteredPaidTests.length > INITIAL_TEST_PREVIEW_LIMIT ? (
              <button
                type="button"
                onClick={() => setShowAllPaid((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
              >
                <span>
                  {showAllPaid
                    ? "Show Fewer"
                    : `View All (${filteredPaidTests.length})`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              hasActiveFilters &&
              allPaidTests.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
                >
                  <span>View All ({allPaidTests.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )
            )}
          </div>

          {isPapersLoadingInitial ? (
            <SectionSkeletonGrid count={3} />
          ) : papersError && publishedTests.length === 0 ? (
            <SectionErrorBanner
              title="Unable to Load Paid Mock Tests"
              message={papersError}
              retrying={papersLoading}
              onRetry={() => void loadCatalog()}
            />
          ) : filteredPaidTests.length === 0 ? (
            <EmptyState
              compact
              icon={Layers}
              title={
                allPaidTests.length === 0
                  ? "No paid mock tests published right now"
                  : "No paid mock tests match your filters"
              }
              description={
                allPaidTests.length === 0
                  ? "Individual paid test papers will appear here once published."
                  : "Try clearing your search query or switching the exam category filter."
              }
              action={
                hasActiveFilters
                  ? { label: "Reset Filters", onClick: resetFilters }
                  : undefined
              }
            />
          ) : (
            <StaggerContainer
              key={`paid-${mainFilter}-${subFilter}-${showAllPaid}`}
              immediate
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
            >
              {visiblePaidTests.map((test) => (
                <StaggerItem key={test.id}>
                  <TestPaperCard test={test} variant="paid" />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* PACKAGE DETAILS MODAL (Opened by "Explore Package") */}
      {selectedBundle && selectedBundleMeta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="package-modal-title"
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedBundle(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-6 py-5 border-b border-slate-100 bg-[#F9FBFF] flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
                  {selectedBundleMeta.examCategories.length > 0
                    ? selectedBundleMeta.examCategories.join(" · ")
                    : `${selectedBundle.category} Test Series`}
                </span>
                <h3
                  id="package-modal-title"
                  className="mt-1 text-lg sm:text-xl font-bold text-[#0B1C39]"
                >
                  {selectedBundle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBundle(null)}
                aria-label="Close package details"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-[#0B1C39]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto clean-scrollbar p-6 space-y-5">
              {selectedBundle.description && (
                <p className="text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                  {selectedBundle.description}
                </p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#F7FAFE] border border-slate-200/80 p-3">
                  <span className="block text-[11px] font-medium text-[#5C6B7F]">
                    Included Tests
                  </span>
                  <span className="mt-0.5 block text-sm font-extrabold text-[#0B1C39]">
                    {selectedBundle.testPaperIds.length} Tests
                  </span>
                </div>
                <div className="rounded-xl bg-[#F7FAFE] border border-slate-200/80 p-3">
                  <span className="block text-[11px] font-medium text-[#5C6B7F]">
                    Total Questions
                  </span>
                  <span className="mt-0.5 block text-sm font-extrabold text-[#0B1C39]">
                    {selectedBundleMeta.totalQuestions > 0
                      ? `${selectedBundleMeta.totalQuestions} Questions`
                      : "As per papers"}
                  </span>
                </div>
                {selectedBundleMeta.subjects.length > 0 && (
                  <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#F7FAFE] border border-slate-200/80 p-3">
                    <span className="block text-[11px] font-medium text-[#5C6B7F]">
                      Subjects
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-[#0B1C39] truncate">
                      {selectedBundleMeta.subjects.join(", ")}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Tests Included in This Package
                </h4>
                {selectedBundlePapers.length === 0 ? (
                  <p className="text-xs text-[#5C6B7F] bg-[#F7FAFE] border border-slate-200/80 rounded-xl p-4">
                    {selectedBundle.testPaperIds.length} test paper(s) configured
                    in this series. Full syllabus tests are accessible on the
                    Student Portal after enrollment.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {selectedBundlePapers.map((paper, idx) => (
                      <div
                        key={paper.id}
                        className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#0B1C39] truncate">
                            {idx + 1}. {paper.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#5C6B7F]">
                            <span>{paper.examCategory || paper.mainCategory}</span>
                            <span>·</span>
                            <span>{paper.totalQuestions} Qs</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {paper.durationMinutes} min
                            </span>
                            <span>·</span>
                            <span>{paper.difficulty}</span>
                          </div>
                        </div>

                        <Link
                          href={`/test-papers/${paper.slug}`}
                          className="text-xs font-bold text-[#0D5EF4] hover:underline shrink-0"
                        >
                          View Paper
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-[#FAFBFD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-[#0B1C39]">
                  {selectedBundle.discountedPrice === 0
                    ? "Free"
                    : `₹${selectedBundle.discountedPrice.toLocaleString("en-IN")}`}
                </span>
                {selectedBundle.originalPrice >
                  selectedBundle.discountedPrice && (
                  <span className="text-sm text-slate-400 line-through">
                    ₹{selectedBundle.originalPrice.toLocaleString("en-IN")}
                  </span>
                )}
              </div>

              {isItemPurchased(
                "test_series",
                selectedBundle.id,
                selectedBundle.title
              ) ? (
                <a
                  href={buildStudentPortalUrl("/student/my-tests")}
                  className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Purchased · Attempt Tests</span>
                </a>
              ) : isAdminSession ? (
                <span className="inline-flex items-center justify-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-4 py-2.5 rounded-xl">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Student Account Required</span>
                </span>
              ) : (
                <a
                  href={buildStudentPortalUrl("/test-papers")}
                  className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl transition-colors"
                >
                  <span>Proceed on Student Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
