"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  ShoppingBag,
} from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import { usePlatform } from "@/lib/context/PlatformContext";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";

export default function CourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { currentUser, courses, addToCart, isItemPurchased } = usePlatform();
  const [activeTab, setActiveTab] = useState<
    "overview" | "syllabus" | "outcomes"
  >("overview");

  const course = courses.find((c) => c.slug === params.slug);

  if (!course) {
    return (
      <>
        <PageBanner title="Course Not Found" breadcrumbLabel="Courses" />
        <div className="py-20 text-center px-4">
          <h2 className="text-2xl font-bold text-[#0B1C39]">
            This course is not available.
          </h2>
          <Link
            href="/courses"
            className="mt-5 inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-sm font-bold px-6 py-3 rounded-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse All Courses</span>
          </Link>
        </div>
      </>
    );
  }

  const purchased = isItemPurchased("course", course.id, course.title);
  const isAdminSession = currentUser?.role === "admin";

  const handleEnrollNow = () => {
    if (purchased || isAdminSession) return;
    addToCart({
      id: course.id,
      itemType: "course",
      title: course.title,
      price: course.discountedPrice,
    });
    router.push("/checkout");
  };

  return (
    <>
      <PageBanner
        title={course.title}
        breadcrumbLabel={course.subCategory}
        subtitle={course.shortDescription}
      />

      <section className="py-14 md:py-18 bg-[#FAFCFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Content (mirrors Course Detail.jpeg) */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="relative aspect-[16/9] rounded-xl overflow-hidden mb-6 bg-slate-100">
                <Image
                  src={course.thumbnail || "/images/engineering-lab.jpg"}
                  alt={course.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 760px"
                  className="object-cover"
                />
                <span className="absolute top-4 left-4 bg-[#0D5EF4] text-white text-xs font-bold px-3.5 py-1.5 rounded-full">
                  {course.category} • {course.subCategory}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-100 text-xs sm:text-sm">
                <div>
                  <span className="text-[#5C6B7F] block">Category</span>
                  <span className="font-bold text-[#0B1C39]">
                    {course.category}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C6B7F] block">Specialization</span>
                  <span className="font-bold text-[#0B1C39]">
                    {course.subCategory}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C6B7F] block">Mock Test Series</span>
                  <span className="font-bold text-[#0D5EF4]">
                    {course.testPapersCount} Included Tests
                  </span>
                </div>
              </div>

              <h2 className="mt-5 text-2xl sm:text-3xl font-bold text-[#0B1C39]">
                {course.title}
              </h2>

              {/* Tabs matching Course Detail.jpeg */}
              <div className="mt-6 flex flex-wrap gap-2 bg-[#F3F6FA] p-1.5 rounded-xl">
                {(
                  [
                    { id: "overview", label: "Overview" },
                    { id: "syllabus", label: "Detailed Syllabus" },
                    { id: "outcomes", label: "Learning Outcomes" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`flex-1 min-w-[120px] py-2.5 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                      activeTab === t.id
                        ? "bg-[#0D5EF4] text-white shadow-sm"
                        : "text-[#0B1C39] hover:bg-white"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {activeTab === "overview" && (
                <div className="mt-6 space-y-5">
                  <p className="text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                    {course.overview}
                  </p>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1C39] mb-3">
                      Subjects Covered
                    </h3>
                    <div className="flex flex-wrap gap-2.5">
                      {course.includedSubjects.map((sub) => (
                        <span
                          key={sub}
                          className="inline-flex items-center gap-1.5 bg-[#EFF7FF] text-[#0D5EF4] text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{sub}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "syllabus" && (
                <div className="mt-6 space-y-3">
                  <h3 className="text-base font-bold text-[#0B1C39] mb-2">
                    Module-by-Module Curriculum
                  </h3>
                  {course.syllabus.map((item, idx) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 rounded-xl bg-[#FAFCFF] border border-slate-200 p-4"
                    >
                      <span className="w-7 h-7 rounded-full bg-[#0D5EF4] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-[#0B1C39] pt-0.5">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "outcomes" && (
                <div className="mt-6 space-y-3">
                  <h3 className="text-base font-bold text-[#0B1C39] mb-2">
                    Key Learning Outcomes
                  </h3>
                  {course.learningOutcomes.map((out) => (
                    <div
                      key={out}
                      className="flex items-start gap-3 rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] p-4"
                    >
                      <CheckCircle2 className="w-5 h-5 text-[#0D5EF4] shrink-0 mt-0.5" />
                      <span className="text-sm font-semibold text-[#0B1C39]">
                        {out}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Sidebar Features Card (mirrors Course Detail.jpeg) */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm lg:sticky lg:top-24">
              <h3 className="text-lg font-bold text-[#0B1C39] pb-4 border-b border-slate-100">
                Course Features
              </h3>

              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-3.5 flex items-center justify-between">
                  <dt className="text-[#5C6B7F] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#0D5EF4]" />
                    <span>Duration</span>
                  </dt>
                  <dd className="font-bold text-[#0B1C39]">{course.duration}</dd>
                </div>
                <div className="py-3.5 flex items-center justify-between">
                  <dt className="text-[#5C6B7F] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#0D5EF4]" />
                    <span>Subjects</span>
                  </dt>
                  <dd className="font-bold text-[#0B1C39]">
                    {course.includedSubjects.length} Included
                  </dd>
                </div>
                <div className="py-3.5 flex items-center justify-between">
                  <dt className="text-[#5C6B7F] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#0D5EF4]" />
                    <span>Test Series</span>
                  </dt>
                  <dd className="font-bold text-[#0B1C39]">
                    {course.testPapersCount} Papers
                  </dd>
                </div>
                <div className="py-3.5 flex items-center justify-between">
                  <dt className="text-[#5C6B7F] flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#0D5EF4]" />
                    <span>Track</span>
                  </dt>
                  <dd className="font-bold text-[#0B1C39]">
                    {course.subCategory}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 pt-4 border-t border-slate-100 text-center">
                <div className="flex items-baseline justify-center gap-2.5">
                  <span className="text-3xl font-extrabold text-[#0B1C39]">
                    ₹{course.discountedPrice.toLocaleString("en-IN")}
                  </span>
                  {course.originalPrice > course.discountedPrice && (
                    <span className="text-sm text-slate-400 line-through">
                      ₹{course.originalPrice.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <div className="mt-5 space-y-3">
                  {purchased ? (
                    <a
                      href={buildStudentPortalUrl("/student/courses")}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-emerald-600/20 transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Already Enrolled — Go to My Courses</span>
                    </a>
                  ) : isAdminSession ? (
                    <div className="w-full flex items-center justify-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold py-3 rounded-full">
                      <Lock className="w-4 h-4" />
                      <span>Student Account Required to Enroll</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleEnrollNow}
                      className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Enroll Now</span>
                    </button>
                  )}

                  <Link
                    href="/test-papers"
                    className="w-full flex items-center justify-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold py-3 rounded-full transition-colors"
                  >
                    <span>Try Free Mock Tests</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
