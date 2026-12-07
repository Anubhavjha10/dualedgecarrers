"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2 } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import CourseCard from "@/components/courses/CourseCard";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { CourseMainCategory } from "@/lib/types/platform";

export default function StudentCoursesPage() {
  const { courses, enrolledCourseIds } = usePlatform();
  const [filter, setFilter] = useState<"All" | CourseMainCategory>("All");

  const publishedCourses = courses.filter((c) => c.isPublished && !c.isArchived);
  const enrolled = publishedCourses.filter((c) =>
    enrolledCourseIds.includes(c.id)
  );
  const catalog = publishedCourses.filter(
    (c) => filter === "All" || c.category === filter
  );

  return (
    <StudentShell
      title="Courses & Packages"
      subtitle="Access your active enrollments and explore structured preparation tracks."
    >
      <div className="space-y-8">
        {/* Enrolled Courses */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#0B1C39] mb-4">
            My Enrolled Courses ({enrolled.length})
          </h2>
          {enrolled.length === 0 ? (
            <p className="text-sm text-[#5C6B7F]">
              No active enrollments yet. Explore the catalog below.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enrolled.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Demo Enrolled</span>
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold text-[#0B1C39]">
                      {c.title}
                    </h3>
                    <p className="text-xs text-[#5C6B7F] mt-0.5">
                      {c.duration} • {c.testPapersCount} Test Papers
                    </p>
                  </div>
                  <Link
                    href={`/courses/${c.slug}`}
                    className="shrink-0 bg-[#0D5EF4] text-white text-xs font-bold px-4 py-2 rounded-full"
                  >
                    Open
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All Catalog */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0B1C39]">
              Browse All Courses
            </h2>
            <div className="flex flex-wrap gap-2">
              {(["All", "Engineering", "Medical", "Technical"] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                      filter === tab
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-white border border-slate-200 text-[#0B1C39]"
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>
          </div>

          {catalog.length === 0 ? (
            <EmptyState
              compact
              icon={BookOpen}
              title={
                publishedCourses.length === 0
                  ? "No courses listed yet"
                  : "No courses available in this category"
              }
              description="Published preparation courses will appear here once added."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {catalog.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
