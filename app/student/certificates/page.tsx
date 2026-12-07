"use client";

import React from "react";
import Link from "next/link";
import { Award, Clock, Sparkles } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentCertificatesPage() {
  const { courses, enrolledCourseIds } = usePlatform();
  const technicalCourses = courses.filter((c) => c.category === "Technical");

  return (
    <StudentShell
      title="Certificates (Future-Ready)"
      subtitle="Pre-college technical completion records will appear here once module assessments are completed."
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] p-5 flex items-start gap-3 text-xs sm:text-sm text-[#0B1C39]">
          <Sparkles className="w-5 h-5 text-[#0D5EF4] shrink-0 mt-0.5" />
          <div>
            <strong>Future-Ready Module:</strong> Completion records for
            DualEdge Careers pre-college technical tracks (Python AI, Java,
            MATLAB, Superlog, and Applied GenAI) will be downloadable here after
            program verification. No external accreditation is implied unless
            explicitly documented.
          </div>
        </div>

        {technicalCourses.length === 0 ? (
          <EmptyState
            compact
            icon={Award}
            title="No technical certification tracks listed yet"
            description="Pre-college technical tracks and completion records will appear here once published."
            action={{
              label: "Explore Technical Certifications",
              href: "/technical-certifications",
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {technicalCourses.map((course) => {
              const enrolled = enrolledCourseIds.includes(course.id);
              return (
                <div
                  key={course.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="w-12 h-12 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-4">
                      <Award className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
                      {course.subCategory}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-[#0B1C39]">
                      {course.title}
                    </h3>
                    <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C6B7F]">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      <span>
                        {enrolled
                          ? "In Progress — Pending Completion"
                          : "Not Yet Enrolled"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <Link
                      href={`/courses/${course.slug}`}
                      className="text-xs font-bold text-[#0D5EF4] hover:underline"
                    >
                      View Track Details →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StudentShell>
  );
}
