"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Cpu,
  Layers,
  Sparkles,
} from "lucide-react";
import { TECHNICAL_COURSES } from "@/lib/site-data";

export default function TechnicalCoursesSection() {
  const [selectedId, setSelectedId] = useState<string>(TECHNICAL_COURSES[0].id);

  const selectedCourse =
    TECHNICAL_COURSES.find((c) => c.id === selectedId) || TECHNICAL_COURSES[0];

  return (
    <div className="space-y-14">
      {/* Course Cards Grid (mirrors Course.jpeg compact horizontal/grid cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TECHNICAL_COURSES.map((course, idx) => {
          const isSelected = course.id === selectedCourse.id;
          return (
            <button
              key={course.id}
              type="button"
              onClick={() => setSelectedId(course.id)}
              className={`text-left rounded-2xl p-6 transition-all border ${
                isSelected
                  ? "bg-white border-[#0D5EF4] shadow-[0_14px_34px_rgba(13,94,244,0.12)] ring-2 ring-[#0D5EF4]/15"
                  : "bg-white border-slate-200 hover:border-[#0D5EF4]/50 shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{course.category}</span>
                </span>
                <span className="text-xs font-bold text-[#5C6B7F]">
                  Track 0{idx + 1}
                </span>
              </div>

              <h3 className="text-lg font-bold text-[#0B1C39]">
                {course.title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#5C6B7F] line-clamp-2 leading-relaxed">
                {course.summary}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                <span className="text-[#5C6B7F]">
                  {course.syllabus.length} Core Modules
                </span>
                <span className="text-[#0D5EF4] inline-flex items-center gap-1">
                  <span>{isSelected ? "Viewing Details" : "View Syllabus"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detailed Course View (mirrors Course Detail.jpeg 2-column layout with right Course Features box) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Main Visual, Syllabus & Impact */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="relative aspect-[16/9] rounded-xl overflow-hidden mb-6 bg-slate-100">
            <Image
              src={selectedCourse.image}
              alt={selectedCourse.title}
              fill
              sizes="(max-width: 1024px) 100vw, 760px"
              className="object-cover"
            />
            <span className="absolute top-4 left-4 bg-[#0D5EF4] text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow">
              {selectedCourse.trackLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#5C6B7F] pb-4 border-b border-slate-100">
            <span className="inline-flex items-center gap-1.5 text-[#0B1C39]">
              <Layers className="w-4 h-4 text-[#0D5EF4]" />
              Category: {selectedCourse.category}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#0B1C39]">
              <Sparkles className="w-4 h-4 text-[#0D5EF4]" />
              Stage: {selectedCourse.level}
            </span>
          </div>

          <h3 className="mt-5 text-2xl sm:text-3xl font-bold text-[#0B1C39]">
            {selectedCourse.title}
          </h3>
          <p className="mt-3 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
            {selectedCourse.summary}
          </p>

          {/* Syllabus Module List */}
          <div className="mt-7">
            <h4 className="text-base font-bold text-[#0B1C39] flex items-center gap-2 mb-4">
              <BookOpen className="w-4 h-4 text-[#0D5EF4]" />
              <span>Module Syllabus</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedCourse.syllabus.map((topic, index) => (
                <div
                  key={topic}
                  className="flex items-center gap-3 rounded-xl bg-[#FAFCFF] border border-slate-200/80 px-4 py-3"
                >
                  <span className="w-6 h-6 rounded-full bg-[#EFF7FF] text-[#0D5EF4] text-xs font-bold flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <span className="text-sm font-semibold text-[#0B1C39]">
                    {topic}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Impact Box */}
          <div className="mt-7 rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4] mb-1">
              Academic &amp; Career Impact
            </div>
            <p className="text-sm sm:text-base font-semibold text-[#0B1C39]">
              {selectedCourse.impact}
            </p>
          </div>
        </div>

        {/* Right: Course Features Sidebar Card (mirrors Course Detail.jpeg sidebar) */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm lg:sticky lg:top-24">
          <h4 className="text-lg font-bold text-[#0B1C39] pb-4 border-b border-slate-100">
            Program Overview
          </h4>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-3.5 flex items-center justify-between gap-2">
              <dt className="text-[#5C6B7F] flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#0D5EF4]" />
                <span>Track</span>
              </dt>
              <dd className="font-semibold text-[#0B1C39] text-right">
                {selectedCourse.trackLabel}
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-2">
              <dt className="text-[#5C6B7F] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0D5EF4]" />
                <span>Syllabus Topics</span>
              </dt>
              <dd className="font-semibold text-[#0B1C39]">
                {selectedCourse.syllabus.length} Core Topics
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-2">
              <dt className="text-[#5C6B7F] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0D5EF4]" />
                <span>Audience</span>
              </dt>
              <dd className="font-semibold text-[#0B1C39] text-right">
                Pre-College Aspirants
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-2">
              <dt className="text-[#5C6B7F] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0D5EF4]" />
                <span>Bundle Option</span>
              </dt>
              <dd className="font-semibold text-[#0D5EF4] text-right">
                All 5 Fast-Track Pack
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-3">
            <Link
              href="/admission-profiling"
              className="flex items-center justify-center gap-2 w-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold py-3.5 px-5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
            >
              <span>Enroll via Admission Profiling</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/contact?inquiry=certifications"
              className="flex items-center justify-center gap-2 w-full bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold py-3 px-5 rounded-full transition-colors"
            >
              <span>Course Inquiry</span>
            </Link>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-[#5C6B7F] text-center">
            Pre-college skill-building curriculum offered by DualEdge Careers to prepare incoming students for university engineering coursework.
          </p>
        </aside>
      </div>
    </div>
  );
}
