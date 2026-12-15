"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Layers, Lock, Package, Search, ShoppingBag } from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import SectionHeading from "@/components/sections/SectionHeading";
import CourseCard from "@/components/courses/CourseCard";
import EmptyState from "@/components/ui/EmptyState";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { CourseMainCategory } from "@/lib/types/platform";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";

const TABS: Array<"All" | CourseMainCategory> = [
  "All",
  "Engineering",
  "Medical",
  "Technical",
];

export default function CoursesPage() {
  const router = useRouter();
  const {
    currentUser,
    courses,
    courseSubCategories,
    packages,
    addToCart,
    isItemPurchased,
  } = usePlatform();
  const isAdminSession = currentUser?.role === "admin";

  const [selectedCategory, setSelectedCategory] = useState<
    "All" | CourseMainCategory
  >("All");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const publishedCourses = courses.filter((c) => c.isPublished && !c.isArchived);

  const availableSubCategories =
    selectedCategory === "All"
      ? []
      : courseSubCategories[selectedCategory] || [];

  const filteredCourses = publishedCourses.filter((course) => {
    const matchesCategory =
      selectedCategory === "All" || course.category === selectedCategory;
    const matchesSub =
      selectedSubCategory === "All" ||
      course.subCategory === selectedSubCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.subCategory.toLowerCase().includes(q) ||
      course.shortDescription.toLowerCase().includes(q);
    return matchesCategory && matchesSub && matchesSearch;
  });

  const publishedPackages = packages.filter((p) => p.isPublished);

  return (
    <>
      <PageBanner
        title="Courses & Programs"
        breadcrumbLabel="Courses"
        subtitle="Structured preparation programs, concept-building modules, and career tracks across Engineering, Medical, and Technical Certifications."
      />

      {/* Course Experience Highlights */}
      <section className="bg-white border-b border-slate-100 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: "Structured Syllabus",
                desc: "Step-by-step modules & topic mastery",
              },
              {
                title: "Concept & Lab Practice",
                desc: "Guided problem solving & hands-on tracks",
              },
              {
                title: "Integrated Mock Tests",
                desc: "Built-in assessments with analytics",
              },
              {
                title: "Mentor Support",
                desc: "Doubt resolution & admission guidance",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl bg-[#FAFCFF] border border-slate-200/80 p-4"
              >
                <CheckCircle2 className="w-5 h-5 text-[#0D5EF4] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#0B1C39]">
                    {item.title}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#5C6B7F] mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Catalog Controls & Course Grid */}
      <section className="py-14 md:py-18 bg-[#FAFCFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Category Tabs & Search */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {TABS.map((tab) => {
                  const active = selectedCategory === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(tab);
                        setSelectedSubCategory("All");
                      }}
                      className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                        active
                          ? "bg-[#0D5EF4] text-white shadow-sm"
                          : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                      }`}
                    >
                      {tab === "All" ? "All Courses" : tab}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search JEE, NEET, Python, Java..."
                  className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>
            </div>

            {availableSubCategories.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#5C6B7F] mr-1">
                  Tracks:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSubCategory("All")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    selectedSubCategory === "All"
                      ? "bg-[#EFF7FF] text-[#0D5EF4] border border-[#0D5EF4]"
                      : "bg-slate-100 text-[#5C6B7F] hover:text-[#0B1C39]"
                  }`}
                >
                  All {selectedCategory}
                </button>
                {availableSubCategories.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSelectedSubCategory(sub)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                      selectedSubCategory === sub
                        ? "bg-[#EFF7FF] text-[#0D5EF4] border border-[#0D5EF4]"
                        : "bg-slate-100 text-[#5C6B7F] hover:text-[#0B1C39]"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-sm text-[#5C6B7F]">
            <span>
              Showing{" "}
              <strong className="text-[#0B1C39]">
                {filteredCourses.length}
              </strong>{" "}
              published courses
            </span>
          </div>

          {filteredCourses.length === 0 ? (
            <EmptyState
              icon={Layers}
              title={
                publishedCourses.length === 0
                  ? "No courses listed yet"
                  : "No courses match your current filter"
              }
              description={
                publishedCourses.length === 0
                  ? "Courses for Engineering, Medical, and Technical Certifications will appear here once published."
                  : "Try switching categories or clearing your search query."
              }
            />
          ) : (
            <StaggerContainer
              key={`${selectedCategory}-${selectedSubCategory}`}
              immediate
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {filteredCourses.map((course) => (
                <StaggerItem key={course.id}>
                  <CourseCard course={course} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* Bundled Packages Section */}
      <section className="py-16 md:py-20 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Bundled Value"
            title="Integrated Preparation Packages"
            highlight="Packages"
            description="Combine courses, entrance form guidance, and mock test series in curated bundles managed by DualEdge Careers."
          />

          {publishedPackages.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                compact
                icon={Package}
                title="No preparation packages listed yet"
                description="Integrated course and mock test bundles will be available here once published."
              />
            </div>
          ) : (
            <StaggerContainer className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-7">
              {publishedPackages.map((pkg) => (
                <StaggerItem
                  key={pkg.id}
                  className="theme-card rounded-2xl p-7 flex flex-col justify-between bg-gradient-to-br from-white to-[#F7FAFF] h-full"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                        <Package className="w-3.5 h-3.5" />
                        <span>{pkg.category} Bundle</span>
                      </span>
                      <span className="text-xs font-semibold text-[#5C6B7F]">
                        {pkg.duration}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#0B1C39]">
                      {pkg.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#5C6B7F] leading-relaxed">
                      {pkg.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-2xl font-extrabold text-[#0B1C39]">
                        ₹{pkg.discountedPrice.toLocaleString("en-IN")}
                      </span>
                      <span className="text-sm text-slate-400 line-through">
                        ₹{pkg.originalPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                    {isItemPurchased("package", pkg.id, pkg.title) ? (
                      <a
                        href={buildStudentPortalUrl("/student/courses")}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-full transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Already Purchased</span>
                      </a>
                    ) : isAdminSession ? (
                      <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-4 py-2.5 rounded-full">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Student Only</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          addToCart({
                            id: pkg.id,
                            itemType: "package",
                            title: pkg.title,
                            price: pkg.discountedPrice,
                          });
                          router.push("/checkout");
                        }}
                        className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-full transition-colors"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>Enroll Package</span>
                      </button>
                    )}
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
