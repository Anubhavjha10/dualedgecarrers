"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  FileQuestion,
  LayoutDashboard,
  Megaphone,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  buildStudentPortalLoginUrl,
  buildStudentPortalTestLoginUrl,
  buildStudentPortalUrl,
} from "@/lib/config/portal-links";
import CourseCard from "@/components/courses/CourseCard";
import TestPaperCard from "@/components/tests/TestPaperCard";
import SectionHeading from "@/components/sections/SectionHeading";
import EmptyState from "@/components/ui/EmptyState";
import ScrollReveal from "@/components/motion/ScrollReveal";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import type { CourseMainCategory } from "@/lib/types/platform";

const COURSE_TABS: Array<{ label: string; value: "All" | CourseMainCategory }> =
  [
    { label: "All Courses", value: "All" },
    { label: "Engineering", value: "Engineering" },
    { label: "Medical", value: "Medical" },
    { label: "Technical Certifications", value: "Technical" },
  ];

const TEST_CATEGORIES_HIGHLIGHT = [
  {
    title: "JEE Previous Year Papers",
    desc: "Session-wise JEE Main & JEE Advanced PYQ simulations with solutions.",
    href: "/test-papers",
  },
  {
    title: "NEET Previous Year Papers",
    desc: "NCERT-aligned NEET-UG previous year papers with post-test analysis.",
    href: "/test-papers",
  },
  {
    title: "Engineering Mock Tests",
    desc: "Timed CBT mocks for BITSAT, VITEEE, MET, COMEDK, MHT-CET & WBJEE.",
    href: "/test-papers",
  },
  {
    title: "Medical Mock Tests",
    desc: "Full-length NEET mocks plus Physics, Chemistry & Biology drills.",
    href: "/test-papers",
  },
];

const PLATFORM_STEPS = [
  {
    step: "01",
    title: "Create Your Student Account.",
    desc: "Register in seconds with your academic stream and contact preferences.",
    icon: UserPlus,
  },
  {
    step: "02",
    title: "Choose Your Course or Test.",
    desc: "Pick Engineering, Medical, or Technical programs and free/paid test series.",
    icon: BookOpen,
  },
  {
    step: "03",
    title: "Enroll or Purchase.",
    desc: "Start free diagnostic mocks immediately or review bundles at checkout.",
    icon: ShoppingBag,
  },
  {
    step: "04",
    title: "Learn, Practice and Track Your Progress.",
    desc: "Monitor test scores, accuracy, and admission counseling milestones.",
    icon: Award,
  },
];

export default function HomepagePlatformSections() {
  const { courses, testPapers, websiteContent, currentUser } = usePlatform();
  const [courseTab, setCourseTab] = useState<"All" | CourseMainCategory>("All");

  const publishedCourses = courses.filter(
    (c) => c.isPublished && !c.isArchived
  );

  const displayedCourses = publishedCourses
    .filter((c) => courseTab === "All" || c.category === courseTab)
    .slice(0, 3);

  const freeMockTests = testPapers
    .filter((t) => t.isPublished && t.isFree)
    .slice(0, 3);

  const paidTestSample = testPapers
    .filter((t) => t.isPublished && !t.isFree)
    .slice(0, 3);

  return (
    <>
      {/* Optional Admin-Controlled Announcement Bar */}
      {websiteContent.showAnnouncement && websiteContent.announcementBanner && (
        <div className="bg-[#EFF7FF] border-y border-[#CFE3FF]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-center gap-3 text-center text-xs sm:text-sm font-semibold text-[#0B1C39]">
            <Megaphone className="w-4 h-4 text-[#0D5EF4] shrink-0" />
            <span>{websiteContent.announcementBanner}</span>
            <Link
              href="/test-papers"
              className="text-[#0D5EF4] font-bold hover:underline"
            >
              Try Free Mocks →
            </Link>
          </div>
        </div>
      )}

      {/* SECTION A — EXPLORE OUR COURSES */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Explore Our Courses"
            title="Find the Right Course for Your Career."
            highlight="Right Course"
            description="Explore structured preparation programs for engineering, medical and technical careers."
          />

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            {COURSE_TABS.map((tab) => {
              const active = courseTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setCourseTab(tab.value)}
                  className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                    active
                      ? "bg-[#0D5EF4] text-white shadow-sm"
                      : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {displayedCourses.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                icon={BookOpen}
                title={
                  publishedCourses.length === 0
                    ? "No courses listed yet"
                    : "No courses listed in this category yet"
                }
                description={
                  publishedCourses.length === 0
                    ? "Preparation courses for Engineering, Medical, and Technical tracks will appear here once published."
                    : "Try switching tabs or check back soon for upcoming batches in this vertical."
                }
              />
            </div>
          ) : (
            <StaggerContainer className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {displayedCourses.map((course) => (
                <StaggerItem key={course.id}>
                  <CourseCard course={course} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}

          <ScrollReveal variant="fade" delay={0.15} className="mt-10 text-center">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-8 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
            >
              <span>View All Courses</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION B — ADMISSION APPLICATION */}
      <section className="py-14 md:py-18 bg-[#FAFCFF] border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="scale">
            <div className="rounded-3xl bg-white border border-slate-200 p-7 sm:p-10 lg:p-12 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D5EF4] mb-2">
                <ClipboardCheck className="w-4 h-4" />
                <span>Admission Application</span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-[36px] font-bold text-[#0B1C39] leading-tight">
                Your Admission Journey Starts Here.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                Get structured guidance for entrance examinations, college
                selection and admission counseling.
              </p>
            </div>

            <Link
              href="/admission-profiling"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-8 py-4 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all shrink-0"
            >
              <span>Fill Admission Profiling Form</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* SECTION C — TEST PAPERS & MOCK TESTS */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <SectionHeading
            eyebrow="Online Test Preparation"
            title="Practice. Evaluate. Improve."
            highlight="Evaluate."
            description="Prepare with previous-year papers, examination-focused mock tests and subject-wise practice."
          />

          {/* 4 Exam Category Pillars */}
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TEST_CATEGORIES_HIGHLIGHT.map((cat) => (
              <StaggerItem key={cat.title}>
                <Link
                  href={cat.href}
                  className="theme-card rounded-2xl p-5 flex flex-col justify-between group h-full"
                >
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-3.5">
                      <FileQuestion className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#0B1C39] group-hover:text-[#0D5EF4]">
                      {cat.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#5C6B7F] leading-relaxed">
                      {cat.desc}
                    </p>
                  </div>
                  <span className="mt-4 text-xs font-bold text-[#0D5EF4] inline-flex items-center gap-1">
                    <span>Open Papers</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>

          {/* Featured Free Mock Tests */}
          <div>
            <ScrollReveal variant="up" className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h3 className="text-xl font-bold text-[#0B1C39]">
                  Featured Free Sample Mock Tests
                </h3>
              </div>
              <Link
                href="/test-papers"
                className="text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
              >
                View All Free &amp; Paid Tests →
              </Link>
            </ScrollReveal>
            {freeMockTests.length === 0 ? (
              <EmptyState
                compact
                icon={Sparkles}
                title="No free sample mock tests available right now"
                description="Free diagnostic papers will appear here as soon as they are published."
              />
            ) : (
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {freeMockTests.map((t) => (
                  <StaggerItem key={t.id}>
                    <TestPaperCard test={t} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </div>

          {/* Paid Test Series Sample */}
          <div>
            <ScrollReveal variant="up">
              <h3 className="text-xl font-bold text-[#0B1C39] mb-6">
                Featured Paid Test Series Papers
              </h3>
            </ScrollReveal>
            {paidTestSample.length === 0 ? (
              <EmptyState
                compact
                icon={FileQuestion}
                title="No paid test series papers listed yet"
                description="Exam-aligned Engineering and Medical mock test series will be listed here soon."
              />
            ) : (
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paidTestSample.map((t) => (
                  <StaggerItem key={t.id}>
                    <TestPaperCard test={t} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/test-papers"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md"
            >
              <span>Explore Test Papers</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {freeMockTests[0] &&
              (!currentUser ? (
                <a
                  href={buildStudentPortalTestLoginUrl(freeMockTests[0])}
                  className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold px-7 py-3.5 rounded-full"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Start Free Mock Test</span>
                </a>
              ) : (
                <Link
                  href={`/test-papers/${freeMockTests[0].slug}?enroll=1`}
                  className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold px-7 py-3.5 rounded-full"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Start Free Mock Test</span>
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* SECTION D — HOW IT WORKS (4-STEP PLATFORM FLOW) */}
      <section className="py-16 md:py-20 bg-[#FAFCFF] border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Student Platform Flow"
            title="Four Steps to Guided Preparation"
            highlight="Guided Preparation"
          />

          <StaggerContainer className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PLATFORM_STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <StaggerItem
                  key={st.step}
                  className="relative theme-card rounded-2xl pt-10 pb-7 px-6 text-center h-full"
                >
                  <span className="absolute top-0 left-5 bg-[#0D5EF4] text-white text-xs font-bold px-2.5 py-1 rounded-b-md">
                    {st.step}
                  </span>
                  <div className="mx-auto w-14 h-14 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#0B1C39]">
                    {st.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                    {st.desc}
                  </p>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* SECTION E — STUDENT DASHBOARD CTA */}
      <section className="py-14 md:py-16 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="scale">
            <div className="rounded-3xl bg-[#EFF7FF] border border-[#CFE3FF] p-7 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D5EF4] mb-2">
                <LayoutDashboard className="w-4 h-4" />
                <span>Unified Student Portal</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1C39]">
                Your Complete Preparation Journey in One Place.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                Track admission applications, review counseling inquiries,
                access enrolled courses, manage test purchases, and analyze your
                mock test accuracy inside your dedicated Student Dashboard.
              </p>
            </div>

            <a
              href={
                currentUser?.role === "student"
                  ? buildStudentPortalUrl("/student/dashboard")
                  : buildStudentPortalLoginUrl({ redirect: "/student/dashboard" })
              }
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-8 py-4 rounded-full shadow-md shadow-[#0D5EF4]/20 shrink-0"
            >
              <span>Access Student Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
