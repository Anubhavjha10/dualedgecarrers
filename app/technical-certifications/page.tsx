import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Code2, Sparkles } from "lucide-react";
import { TECHNICAL_COURSES, TECHNICAL_SKILLS_INDEX } from "@/lib/site-data";
import PageBanner from "@/components/sections/PageBanner";
import SectionHeading from "@/components/sections/SectionHeading";
import TechnicalCoursesSection from "@/components/sections/TechnicalCoursesSection";
import DistributionChart from "@/components/sections/DistributionChart";
import CtaBanner from "@/components/sections/CtaBanner";
import ScrollReveal from "@/components/motion/ScrollReveal";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";

export const metadata: Metadata = {
  title: "Technical Certifications",
  description:
    "Build your technical edge before college begins with DualEdge Careers pre-college training in Python for AI & Data Science, Core & Advanced Java, MATLAB, Superlog, and Applied Generative AI.",
};

export default function TechnicalCertificationsPage() {
  return (
    <>
      <PageBanner
        title="Technical Certifications"
        breadcrumbLabel="Technical Certifications"
        subtitle="Industry-Oriented Technical Skills for Tomorrow's Engineers."
      />

      {/* 1. Headline & Pre-College Value Proposition */}
      <section className="py-14 md:py-18 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="scale">
            <div className="rounded-3xl bg-[#FAFCFF] border border-slate-200/80 p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D5EF4] mb-2">
                <Sparkles className="w-4 h-4" />
                <span>AI &amp; Coding Education</span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-[38px] font-bold text-[#0B1C39] leading-tight">
                Build Your Technical Edge Before College Begins.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                Industry-Oriented Technical Skills for Tomorrow&apos;s
                Engineers. Bridge the gap between Class 12 entrance exams and
                first-year university engineering coursework with structured
                tracks — available individually or as the{" "}
                <strong className="text-[#0B1C39]">
                  All 5 Fast-Track Pack
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-wrap gap-3.5 shrink-0">
              <Link
                href="/admission-profiling"
                className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
              >
                <span>Enroll in Fast-Track Pack</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact?inquiry=certifications"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-300 text-[#0B1C39] text-sm font-bold px-6 py-3.5 rounded-full transition-colors"
              >
                <span>Request Syllabus Details</span>
              </Link>
            </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 2. Interactive Course Selector & Detailed Syllabus View */}
      <section className="py-12 md:py-16 bg-[#FAFCFF] border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Curriculum Explorer"
            title="Five Pre-College Technical Tracks"
            highlight="Technical Tracks"
            description="Select any course card below to review its complete module syllabus and academic impact."
          />

          <div className="mt-12">
            <ScrollReveal variant="up">
              <TechnicalCoursesSection />
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 3. Complete Course Syllabus Directory (ensuring all 5 courses are also scannable at once) */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <SectionHeading
            eyebrow="Complete Syllabus Summary"
            title="All Technical Tracks at a Glance"
            highlight="at a Glance"
          />

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TECHNICAL_COURSES.map((course) => (
              <StaggerItem
                key={course.id}
                className="theme-card rounded-2xl p-6 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <div className="w-9 h-9 rounded-lg bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                      <Code2 className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                      {course.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1C39]">
                    {course.title}
                  </h3>
                  <ul className="mt-4 space-y-2">
                    {course.syllabus.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-sm text-[#5C6B7F]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <p className="text-xs font-semibold text-[#0B1C39]">
                    Impact:{" "}
                    <span className="font-normal text-[#5C6B7F]">
                      {course.impact}
                    </span>
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <DistributionChart
            eyebrow="Indicative Skills Distribution"
            title="Technical Skills Index"
            segments={TECHNICAL_SKILLS_INDEX}
            disclaimer="Label: Brochure's indicative technical skills index illustrating DualEdge Careers' curriculum emphasis across AI/Python, Java systems, MATLAB simulation, and VLSI hardware verification."
          />
        </div>
      </section>

      <CtaBanner
        heading="Start Building Your Pre-College Technical Edge."
        description="Select individual technical modules or the All 5 Fast-Track Pack directly inside your Student Admission Profiling form."
        primaryLabel="Select Track & Enroll"
        primaryHref="/admission-profiling"
        secondaryLabel="Course Inquiry"
        secondaryHref="/contact?inquiry=certifications"
      />
    </>
  );
}
