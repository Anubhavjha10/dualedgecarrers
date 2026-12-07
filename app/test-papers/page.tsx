"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Layers, Search, ShoppingBag, Sparkles } from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import SectionHeading from "@/components/sections/SectionHeading";
import TestPaperCard from "@/components/tests/TestPaperCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import { usePlatform } from "@/lib/context/PlatformContext";

const MAIN_FILTERS = ["All", "Engineering", "Medical", "Other"] as const;

export default function TestPapersPage() {
  const router = useRouter();
  const { testPapers, testCategories, testSeries, addToCart } = usePlatform();

  const [mainFilter, setMainFilter] =
    useState<(typeof MAIN_FILTERS)[number]>("All");
  const [subFilter, setSubFilter] = useState<string>("All");
  const [pricingFilter, setPricingFilter] = useState<"all" | "free" | "paid">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const publishedTests = testPapers.filter(
    (t) => t.isPublished && !t.isArchived
  );

  const freeTests = publishedTests.filter((t) => t.isFree);

  const publishedBundles = testSeries.filter((b) => b.isPublished);

  const subCategoryOptions =
    mainFilter === "All" ? [] : testCategories[mainFilter] || [];

  const filteredTests = publishedTests.filter((t) => {
    const matchesMain =
      mainFilter === "All" || t.mainCategory === mainFilter;
    const matchesSub = subFilter === "All" || t.examCategory === subFilter;
    const matchesPrice =
      pricingFilter === "all" ||
      (pricingFilter === "free" && t.isFree) ||
      (pricingFilter === "paid" && !t.isFree);
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.examCategory.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q);
    return matchesMain && matchesSub && matchesPrice && matchesSearch;
  });

  return (
    <>
      <PageBanner
        title="Test Papers & Online Mock Tests"
        breadcrumbLabel="Test Papers"
        subtitle="Practice with free diagnostic sample tests, previous-year papers, and exam-aligned Engineering & Medical mock series."
      />

      {/* Free Sample Mock Tests Highlight */}
      <section className="py-12 md:py-16 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Free Access — No Payment Required</span>
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1C39]">
                Featured Free Sample Mock Tests
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#5C6B7F]">
              Attempt immediately with timer, question palette &amp; instant score analysis
            </p>
          </div>

          {freeTests.length === 0 ? (
            <EmptyState
              compact
              icon={Sparkles}
              title="No free sample mock tests available right now"
              description="Free diagnostic sample papers will appear here once published."
            />
          ) : (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {freeTests.map((test) => (
                <StaggerItem key={test.id}>
                  <TestPaperCard test={test} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* Full Test Paper Catalog */}
      <section className="py-14 md:py-18 bg-[#FAFCFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <SectionHeading
            eyebrow="Complete Test Catalog"
            title="Previous Year Papers & Subject Mock Tests"
            highlight="Mock Tests"
          />

          {/* Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {MAIN_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setMainFilter(cat);
                      setSubFilter("All");
                    }}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                      mainFilter === cat
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                    }`}
                  >
                    {cat === "All" ? "All Categories" : cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-full bg-[#F3F6FA] p-1 text-xs font-bold">
                  {(["all", "free", "paid"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPricingFilter(p)}
                      className={`px-3.5 py-1.5 rounded-full capitalize transition-colors ${
                        pricingFilter === p
                          ? "bg-white text-[#0D5EF4] shadow-sm"
                          : "text-[#5C6B7F]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search JEE, NEET, BITSAT..."
                    className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-9 pr-4 py-2 text-xs sm:text-sm focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {subCategoryOptions.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSubFilter("All")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    subFilter === "All"
                      ? "bg-[#EFF7FF] text-[#0D5EF4] border border-[#0D5EF4]"
                      : "bg-slate-100 text-[#5C6B7F]"
                  }`}
                >
                  All {mainFilter} Papers
                </button>
                {subCategoryOptions.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubFilter(sub)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      subFilter === sub
                        ? "bg-[#EFF7FF] text-[#0D5EF4] border border-[#0D5EF4]"
                        : "bg-slate-100 text-[#5C6B7F]"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredTests.length === 0 ? (
            <EmptyState
              icon={Layers}
              title={
                publishedTests.length === 0
                  ? "No test papers available right now"
                  : "No test papers match your filter"
              }
              description={
                publishedTests.length === 0
                  ? "Previous-year papers and mock tests will appear here once published."
                  : "Try resetting your category, pricing filter, or search query."
              }
            />
          ) : (
            <StaggerContainer
              key={`${mainFilter}-${subFilter}-${pricingFilter}`}
              immediate
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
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

      {/* Bundled Test Series */}
      <section className="py-16 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Bundled Test Series"
            title="Multi-Exam Test Series Bundles"
            highlight="Test Series"
          />

          {publishedBundles.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                compact
                icon={Award}
                title="No test series bundles available right now"
                description="Multi-exam mock test bundles will be listed here once published."
              />
            </div>
          ) : (
            <StaggerContainer className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-7">
              {publishedBundles.map((bundle) => (
                <StaggerItem
                  key={bundle.id}
                  className="theme-card rounded-2xl p-7 flex flex-col justify-between bg-gradient-to-br from-white to-[#F7FAFF] h-full"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                        <Award className="w-3.5 h-3.5" />
                        <span>{bundle.category} Test Series</span>
                      </span>
                      <span className="text-xs font-semibold text-[#5C6B7F]">
                        {bundle.testPaperIds.length} Paid Papers Included
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#0B1C39]">
                      {bundle.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#5C6B7F]">
                      {bundle.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-extrabold text-[#0B1C39]">
                        ₹{bundle.discountedPrice}
                      </span>
                      <span className="text-sm text-slate-400 line-through">
                        ₹{bundle.originalPrice}
                      </span>
                    </div>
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
                      className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-full transition-colors"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Buy Bundle</span>
                    </button>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>
    </>
  );
}
