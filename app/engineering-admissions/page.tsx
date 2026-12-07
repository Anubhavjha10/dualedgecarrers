import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Compass,
  FileCheck2,
  ImageIcon,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  ENGINEERING_EXAMS_PATHWAY,
  ENGINEERING_FORM_EXAMS,
  ENGINEERING_PORTFOLIO_DISTRIBUTION,
} from "@/lib/site-data";
import PageBanner from "@/components/sections/PageBanner";
import SectionHeading from "@/components/sections/SectionHeading";
import DistributionChart from "@/components/sections/DistributionChart";
import CtaBanner from "@/components/sections/CtaBanner";
import ScrollReveal from "@/components/motion/ScrollReveal";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";

export const metadata: Metadata = {
  title: "Engineering Admissions",
  description:
    "Strategic Engineering Admissions guidance covering JEE Main, JEE Advanced, BITSAT, VITEEE, MET, state CETs, Form Filling Desk, JoSAA/CSAB/JAC Delhi counseling, and direct admission guidance.",
};

const FORM_DESK_CHECKS = [
  {
    title: "Document Validation",
    description:
      "Pre-submission verification of Class 10/12 marksheets, category/EWS certificates, and identity records.",
    icon: FileCheck2,
  },
  {
    title: "Photograph Specifications",
    description:
      "Exact background, dimension, and signature format checks to prevent portal rejection or discrepancies.",
    icon: ImageIcon,
  },
  {
    title: "Exam City Selection",
    description:
      "Strategic test center prioritization based on logistics, session schedules, and early slot availability.",
    icon: MapPin,
  },
  {
    title: "Deadline Monitoring",
    description:
      "Proactive tracking of registration windows, fee deadlines, correction portals, and admit card releases.",
    icon: CalendarCheck,
  },
];

const COUNSELING_PORTALS = [
  {
    name: "JoSAA",
    scope: "Joint Seat Allocation Authority for IITs, NITs, IIITs & GFTIs",
  },
  {
    name: "CSAB",
    scope: "Central Seat Allocation Board special & supernumerary rounds",
  },
  {
    name: "JAC Delhi",
    scope: "Joint Admission Counseling for DTU, NSUT, IIIT-D & IGDTUW",
  },
  {
    name: "State Counseling Portals",
    scope: "MHT-CET CAP, WBJEE, COMEDK, UPTAC, REAP & regional state portals",
  },
];

const ROUND_OPTIONS = [
  {
    action: "Freeze",
    badge: "Confirm Seat",
    description:
      "Accept the currently allotted seat and branch permanently without participating in further upward rounds.",
  },
  {
    action: "Float",
    badge: "Upgrade Across Institutes",
    description:
      "Retain the allotted seat while keeping all higher-ranked institute and branch preferences active for next rounds.",
  },
  {
    action: "Slide",
    badge: "Upgrade Within Institute",
    description:
      "Accept the allotted institute while remaining eligible for a higher-preference branch inside the same college.",
  },
  {
    action: "Spot Rounds",
    badge: "Final Vacancy Rounds",
    description:
      "Targeted participation in CSAB special rounds and institute-level spot rounds for remaining vacant seats.",
  },
];

export default function EngineeringAdmissionsPage() {
  return (
    <>
      <PageBanner
        title="Engineering Admissions"
        breadcrumbLabel="Engineering Admissions"
        subtitle="Structured exam roadmaps, error-free entrance form filing, and data-backed counseling strategy for B.Tech & B.E. aspirants."
      />

      {/* 1. Intro & Visual Hero Card */}
      <section className="py-14 md:py-18 bg-white overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <ScrollReveal variant="left" className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#0D5EF4]">
                Engineering Admission Counseling
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl md:text-[36px] font-bold text-[#0B1C39] leading-tight">
                Navigate Every Engineering Entrance &amp; Counseling Portal with Clarity
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                Engineering aspirants often balance 6 to 10 parallel entrance
                examinations alongside Class 12 boards. DualEdge Careers keeps
                every form, document, and choice-filling round organized so you
                never lose an eligible seat to a technical mistake or missed
                portal deadline.
              </p>

              <div className="mt-7 flex flex-wrap gap-3.5">
                <Link
                  href="/admission-profiling"
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                >
                  <span>Start Engineering Profiling</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact?inquiry=engineering"
                  className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold px-6 py-3.5 rounded-full transition-colors"
                >
                  <span>Inquire Now</span>
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="right" delay={0.1} className="lg:col-span-6">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border-4 border-white">
                <Image
                  src="/images/engineering-lab.jpg"
                  alt="Engineering students collaborating in an innovation laboratory"
                  fill
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 2. Entrance Examination Pathway */}
      <section className="py-14 md:py-18 bg-[#05283B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Entrance Examination Pathway"
            title="Key National & Premier Private Engineering Gateways"
            highlight="Engineering Gateways"
            light
          />

          <StaggerContainer className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {ENGINEERING_EXAMS_PATHWAY.map((exam, index) => (
              <StaggerItem
                key={exam.name}
                className="relative rounded-2xl bg-white/10 border border-white/15 p-5 flex flex-col justify-between h-full"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#0D5EF4] text-white text-xs font-bold">
                    0{index + 1}
                  </span>
                  {index < ENGINEERING_EXAMS_PATHWAY.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-[#60A5FA] hidden lg:block" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{exam.name}</h3>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {exam.role}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 3. CORE SERVICE 1: FORM FILLING DESK */}
      <section id="form-desk" className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Our Core Service 01"
            title="Entrance Form Filling Desk"
            highlight="Form Filling Desk"
            description="Complete application assistance across 10 major engineering entrance tests with end-to-end validation and deadline alerts."
          />

          {/* 4 Validation Pillars */}
          <StaggerContainer className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FORM_DESK_CHECKS.map((check) => {
              const Icon = check.icon;
              return (
                <StaggerItem key={check.title} className="theme-card rounded-xl p-6 h-full">
                  <div className="w-12 h-12 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#0B1C39]">
                    {check.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                    {check.description}
                  </p>
                </StaggerItem>
              );
            })}
          </StaggerContainer>

          {/* 10 Supported Examinations Grid */}
          <ScrollReveal variant="up" className="mt-12 bg-[#FAFCFF] border border-slate-200/80 rounded-2xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-[#0B1C39] mb-5">
              Supported Engineering Entrance Applications
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {ENGINEERING_FORM_EXAMS.map((exam) => (
                <div
                  key={exam.code}
                  className="bg-white rounded-xl border border-slate-200/90 p-4 hover:border-[#0D5EF4] transition-colors"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0D5EF4]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{exam.code}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#5C6B7F] leading-relaxed">
                    {exam.note}
                  </p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 4. CORE SERVICE 2: COUNSELING STRATEGY */}
      <section
        id="counseling-strategy"
        className="py-16 md:py-20 bg-[#FAFCFF] border-y border-slate-100"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Our Core Service 02"
            title="Counseling Strategy & Choice Filling"
            highlight="Counseling Strategy"
            description="Structured preference-order engineering across central and state counseling authorities, with clear round-by-round decision guidance."
          />

          {/* Portals */}
          <StaggerContainer className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {COUNSELING_PORTALS.map((portal) => (
              <StaggerItem key={portal.name} className="theme-card rounded-xl p-6 h-full">
                <div className="w-11 h-11 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-4">
                  <Compass className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  {portal.name}
                </h3>
                <p className="mt-2 text-sm text-[#5C6B7F] leading-relaxed">
                  {portal.scope}
                </p>
              </StaggerItem>
            ))}
          </StaggerContainer>

          {/* Freeze, Float, Slide & Spot Rounds */}
          <ScrollReveal variant="up" className="mt-10 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2.5 mb-6">
              <RefreshCw className="w-5 h-5 text-[#0D5EF4]" />
              <h3 className="text-lg sm:text-xl font-bold text-[#0B1C39]">
                Understanding Counseling Round Actions: Freeze, Float, Slide &amp; Spot Rounds
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {ROUND_OPTIONS.map((opt) => (
                <div
                  key={opt.action}
                  className="rounded-xl bg-[#FAFCFF] border border-slate-200/80 p-5"
                >
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                    {opt.badge}
                  </span>
                  <h4 className="mt-3 text-lg font-bold text-[#0B1C39]">
                    {opt.action}
                  </h4>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                    {opt.description}
                  </p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. CORE SERVICE 3: DIRECT ADMISSION GUIDANCE + PORTFOLIO DISTRIBUTION */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <ScrollReveal variant="up">
            <div className="theme-card rounded-2xl p-7 sm:p-10 bg-gradient-to-br from-white to-[#F5F9FF]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D5EF4] mb-2">
                  <Building2 className="w-4 h-4" />
                  <span>Our Core Service 03</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-[#0B1C39]">
                  Direct Admission Guidance
                </h3>
                <p className="mt-3 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                  Transparent advisory for eligible students exploring
                  institutional or management quota admissions in recognized
                  private engineering colleges and deemed universities —
                  aligned with institutional eligibility criteria, fee budgets,
                  and academic branch priorities.
                </p>
                <div className="mt-4 flex flex-wrap gap-4 text-xs sm:text-sm font-medium text-[#0B1C39]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0D5EF4]" />
                    Eligibility &amp; Documentation Review
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#0D5EF4]" />
                    Recognized Private &amp; Deemed Options
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <Link
                  href="/contact?inquiry=engineering"
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md transition-all"
                >
                  <span>Request Engineering Counseling</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            </div>
          </ScrollReveal>

          <DistributionChart
            eyebrow="Indicative Portfolio Overview"
            title="Engineering Portfolio Distribution"
            segments={ENGINEERING_PORTFOLIO_DISTRIBUTION}
            disclaimer="Disclaimer: These percentages represent DualEdge Careers' brochure-level indicative portfolio distribution across engineering admission pathways and do not represent official government or institutional seat availability."
          />
        </div>
      </section>

      <CtaBanner
        heading="Plan Your Engineering Admission Strategy Today."
        description="Complete your Student Admission Profiling or reach our Form Desk to map JEE, BITSAT, VITEEE, MET, and State CET timelines."
        primaryLabel="Start Engineering Profiling"
        primaryHref="/admission-profiling"
        secondaryLabel="Engineering Inquiry"
        secondaryHref="/contact?inquiry=engineering"
      />
    </>
  );
}
