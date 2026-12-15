"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Layers,
  Lock,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import TestPaperCard from "@/components/tests/TestPaperCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import { usePlatform } from "@/lib/context/PlatformContext";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";

const MAIN_FILTERS = ["All", "Engineering", "Medical", "Other"] as const;

export default function TestPapersPage() {
  const router = useRouter();
  const {
    currentUser,
    testPapers,
    testCategories,
    courseSubCategories,
    testSeries,
    addToCart,
    isItemPurchased,
  } = usePlatform();
  const isAdminSession = currentUser?.role === "admin";

  const [mainFilter, setMainFilter] =
    useState<(typeof MAIN_FILTERS)[number]>("All");
  const [subFilter, setSubFilter] = useState<string>("All");
  const [pricingFilter, setPricingFilter] = useState<"all" | "free" | "paid">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const publishedTests = useMemo(
    () => testPapers.filter((t) => t.isPublished && !t.isArchived),
    [testPapers]
  );

  const freeCount = useMemo(
    () => publishedTests.filter((t) => t.isFree).length,
    [publishedTests]
  );

  const publishedBundles = useMemo(
    () => testSeries.filter((b) => b.isPublished),
    [testSeries]
  );

  const subCategoryOptions = useMemo(() => {
    if (mainFilter === "All") return [];
    const courseKey = mainFilter === "Other" ? "Technical" : mainFilter;
    const fromTests = publishedTests
      .filter((t) => t.mainCategory === mainFilter && t.examCategory.trim())
      .map((t) => t.examCategory.trim());
    const merged = [
      ...fromTests,
      ...(testCategories[mainFilter] || []),
      ...(courseSubCategories[courseKey] || []),
    ];
    return Array.from(
      new Map(merged.filter(Boolean).map((c) => [c.toLowerCase(), c])).values()
    );
  }, [mainFilter, publishedTests, testCategories, courseSubCategories]);

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedTests.filter((t) => {
      const matchesMain =
        mainFilter === "All" || t.mainCategory === mainFilter;
      const matchesSub =
        subFilter === "All" ||
        t.examCategory.trim().toLowerCase() === subFilter.trim().toLowerCase();
      const matchesPrice =
        pricingFilter === "all" ||
        (pricingFilter === "free" && t.isFree) ||
        (pricingFilter === "paid" && !t.isFree);
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.examCategory.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q);
      return matchesMain && matchesSub && matchesPrice && matchesSearch;
    });
  }, [publishedTests, mainFilter, subFilter, pricingFilter, searchQuery]);

  const hasActiveFilters =
    mainFilter !== "All" ||
    subFilter !== "All" ||
    pricingFilter !== "all" ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setMainFilter("All");
    setSubFilter("All");
    setPricingFilter("all");
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-[#F5F8FD]">
      {/* Unified Page Header */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C6B7F]"
          >
            <Link href="/" className="text-[#0D5EF4] hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[#0B1C39]">Test Papers &amp; Mock Tests</span>
          </nav>

          <div className="mt-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1C39] tracking-tight">
                Online Mock Tests &amp; Practice Papers
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F] max-w-2xl">
                Full-screen CBT interface with live timer, question palette, negative marking &amp; instant step-by-step solutions.
              </p>
            </div>

            {/* Live Catalog Summary Pills */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="rounded-xl bg-[#F5F8FD] border border-slate-200/80 px-3.5 py-2 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0D5EF4]" />
                <div className="leading-tight">
                  <span className="block text-xs font-extrabold text-[#0B1C39]">
                    {publishedTests.length}
                  </span>
                  <span className="block text-[10px] font-semibold text-[#5C6B7F]">
                    Live Tests
                  </span>
                </div>
              </div>

              {freeCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setPricingFilter(pricingFilter === "free" ? "all" : "free")
                  }
                  className={`rounded-xl border px-3.5 py-2 flex items-center gap-2 transition-colors ${
                    pricingFilter === "free"
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <div className="leading-tight text-left">
                    <span className="block text-xs font-extrabold">
                      {freeCount} Free
                    </span>
                    <span className="block text-[10px] font-semibold opacity-85">
                      Sample Mocks
                    </span>
                  </div>
                </button>
              )}

              {publishedBundles.length > 0 && (
                <a
                  href="#test-series-bundles"
                  className="rounded-xl bg-[#EFF7FF] border border-blue-200 px-3.5 py-2 flex items-center gap-2 text-[#0D5EF4] hover:bg-blue-100 transition-colors"
                >
                  <Award className="w-4 h-4" />
                  <div className="leading-tight text-left">
                    <span className="block text-xs font-extrabold">
                      {publishedBundles.length} Series
                    </span>
                    <span className="block text-[10px] font-semibold">
                      Bundles
                    </span>
                  </div>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Area */}
      <section className="py-7 sm:py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Sleek Filter Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              {/* Exam Categories */}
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
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        active
                          ? "bg-[#0D5EF4] text-white shadow-xs"
                          : "bg-[#F4F7FB] text-[#0B1C39] hover:bg-slate-200/80"
                      }`}
                    >
                      <span>{cat === "All" ? "All Categories" : cat}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${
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

              {/* Pricing Segmented Control + Search */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-xl bg-[#F4F7FB] p-1 text-xs font-bold border border-slate-200/70">
                  {(["all", "free", "paid"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPricingFilter(p)}
                      className={`px-3 py-1.5 rounded-lg capitalize transition-colors ${
                        pricingFilter === p
                          ? "bg-white text-[#0D5EF4] shadow-xs"
                          : "text-[#5C6B7F] hover:text-[#0B1C39]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 sm:w-64 sm:flex-initial">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search test, exam, or subject..."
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

            {/* Sub-Category Chips when a Main Category is Selected */}
            {subCategoryOptions.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F] mr-1">
                  Sub-Category:
                </span>
                <button
                  type="button"
                  onClick={() => setSubFilter("All")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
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
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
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

          {/* Results Count / Clear Filter Row */}
          {publishedTests.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#5C6B7F] px-1">
              <span>
                Showing{" "}
                <strong className="text-[#0B1C39]">{filteredTests.length}</strong>{" "}
                of {publishedTests.length} mock test paper(s)
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-[#0D5EF4] font-bold hover:underline"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          )}

          {/* Test Papers Grid */}
          {filteredTests.length === 0 ? (
            <EmptyState
              icon={Layers}
              title={
                publishedTests.length === 0
                  ? "No test papers available right now"
                  : "No test papers match your filters"
              }
              description={
                publishedTests.length === 0
                  ? "Previous-year papers and mock tests will appear here once published."
                  : "Try clearing your search or switching category and pricing filters."
              }
              action={
                hasActiveFilters
                  ? { label: "Reset All Filters", onClick: resetFilters }
                  : undefined
              }
            />
          ) : (
            <StaggerContainer
              key={`${mainFilter}-${subFilter}-${pricingFilter}`}
              immediate
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
            >
              {filteredTests.map((test) => (
                <StaggerItem key={test.id}>
                  <TestPaperCard test={test} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* Bundled Test Series (shown cleanly when bundles are published) */}
      {publishedBundles.length > 0 && (
        <section
          id="test-series-bundles"
          className="py-12 bg-white border-t border-slate-200/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1 rounded-full">
                  <Award className="w-3.5 h-3.5" />
                  <span>Combo Packs</span>
                </span>
                <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-[#0B1C39]">
                  Multi-Exam Test Series Bundles
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#5C6B7F]">
                Save more when unlocking multiple full-length mock tests together.
              </p>
            </div>

            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {publishedBundles.map((bundle) => (
                <StaggerItem
                  key={bundle.id}
                  className="rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between bg-gradient-to-br from-white to-[#F7FAFF] shadow-xs hover:shadow-md transition-shadow h-full"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                        <Award className="w-3.5 h-3.5" />
                        <span>{bundle.category} Test Series</span>
                      </span>
                      <span className="text-xs font-semibold text-[#5C6B7F]">
                        {bundle.testPaperIds.length} Papers Included
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#0B1C39]">
                      {bundle.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                      {bundle.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-4">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold text-[#0B1C39]">
                        ₹{bundle.discountedPrice}
                      </span>
                      {bundle.originalPrice > bundle.discountedPrice && (
                        <span className="text-sm text-slate-400 line-through">
                          ₹{bundle.originalPrice}
                        </span>
                      )}
                    </div>
                    {isItemPurchased("test_series", bundle.id, bundle.title) ? (
                      <a
                        href={buildStudentPortalUrl("/student/my-tests")}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Purchased • Attempt Tests</span>
                      </a>
                    ) : isAdminSession ? (
                      <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-4 py-2.5 rounded-xl">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Student Only</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          addToCart({
                            id: bundle.id,
                            itemType: "test_series",
                            title: bundle.title,
                            price: bundle.discountedPrice,
                          });
                          router.push("/checkout");
                        }}
                        className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>Unlock Bundle</span>
                      </button>
                    )}
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      )}
    </div>
  );
}
