import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import {
  MEDICAL_PATHWAY,
  MEDICAL_PROGRAMS,
  MEDICAL_QUOTA_DISTRIBUTION,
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
  title: "Medical Admissions",
  description:
    "Dedicated NEET-UG and Medical Admissions counseling for MBBS, BDS, BAMS, BHMS, BUMS, BSMS, B.Sc Nursing, and Allied Healthcare with MCC & State Quota strategy.",
};

const NEET_FORM_FEATURES = [
  "NTA NEET-UG end-to-end application filing support",
  "Accurate qualifying examination code selection guidance",
  "Category, EWS, and PwD certificate validation checks",
  "Active application correction window monitoring & alerts",
];

const COUNSELING_FEATURES = [
  "15% All India Quota (AIQ) guidance via MCC centralized portal",
  "85% State Quota counseling registration & domicile rules",
  "AYUSH Admissions Central Counseling Committee (AACCC) support",
  "Historical cutoff trend analysis across rounds and categories",
];

export default function MedicalAdmissionsPage() {
  return (
    <>
      <PageBanner
        title="Medical Admissions"
        breadcrumbLabel="Medical Admissions"
        subtitle="Dedicated NEET-UG application support, MCC & State Quota counseling strategy, and AYUSH/Allied Healthcare guidance."
      />

      {/* 1. Intro & Visual */}
      <section className="py-14 md:py-18 bg-white overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <ScrollReveal variant="left" className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#0D5EF4]">
                NEET-UG &amp; Medical Counseling
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl md:text-[36px] font-bold text-[#0B1C39] leading-tight">
                Guided Medical Admission Pathways from NEET-UG to Counseling
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                From choosing the right NEET qualifying code during NTA
                registration to navigating simultaneous MCC All India Quota,
                State Quota, and AYUSH AACCC counseling rounds, DualEdge Careers
                helps medical aspirants and parents execute every step with
                clarity.
              </p>

              <div className="mt-7 flex flex-wrap gap-3.5">
                <Link
                  href="/admission-profiling"
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                >
                  <span>Start Medical Profiling</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact?inquiry=medical"
                  className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold px-6 py-3.5 rounded-full transition-colors"
                >
                  <span>Medical Inquiry</span>
                </Link>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="right" delay={0.1} className="lg:col-span-6">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border-4 border-white">
                <Image
                  src="/images/medical-prep.jpg"
                  alt="Medical aspirant studying anatomy with textbooks and stethoscope"
                  fill
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 2. Medical Degree Pathway */}
      <section className="py-14 md:py-18 bg-[#05283B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Medical Degree Pathway"
            title="NEET-UG Gateway to Medical & AYUSH Degrees"
            highlight="Medical & AYUSH"
            light
          />

          <StaggerContainer className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {MEDICAL_PATHWAY.map((step, index) => (
              <StaggerItem
                key={step.name}
                className="rounded-2xl bg-white/10 border border-white/15 p-5 flex flex-col justify-between h-full"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0D5EF4] text-white text-xs font-bold">
                    0{index + 1}
                  </span>
                  {index < MEDICAL_PATHWAY.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-[#60A5FA] hidden lg:block" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{step.name}</h3>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {step.role}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* 3. Core Medical Services */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Core Medical Services"
            title="Structured Support Across Forms, Counseling & Seat Pathways"
            highlight="Seat Pathways"
          />

          <StaggerContainer className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-7">
            {/* NEET Form Assistance */}
            <StaggerItem className="theme-card rounded-2xl p-7 flex flex-col justify-between h-full">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-5">
                  <FileCheck2 className="w-7 h-7" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                  Service 01
                </span>
                <h3 className="mt-1 text-xl font-bold text-[#0B1C39]">
                  NEET Form Assistance
                </h3>
                <ul className="mt-5 space-y-3">
                  {NEET_FORM_FEATURES.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-[#5C6B7F]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 text-xs font-semibold text-[#0B1C39] flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#0D5EF4]" />
                <span>NTA Compliance &amp; Verification</span>
              </div>
            </StaggerItem>

            {/* MCC & State Counseling */}
            <StaggerItem className="theme-card rounded-2xl p-7 flex flex-col justify-between h-full">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-5">
                  <TrendingUp className="w-7 h-7" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                  Service 02
                </span>
                <h3 className="mt-1 text-xl font-bold text-[#0B1C39]">
                  MCC &amp; State Counseling
                </h3>
                <ul className="mt-5 space-y-3">
                  {COUNSELING_FEATURES.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-[#5C6B7F]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 text-xs font-semibold text-[#0B1C39] flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-[#0D5EF4]" />
                <span>AIQ, State &amp; AYUSH AACCC</span>
              </div>
            </StaggerItem>

            {/* Direct Admission Guidance */}
            <StaggerItem className="h-full">
            <div
              id="direct-admission"
              className="theme-card rounded-2xl p-7 flex flex-col justify-between h-full"
            >
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-5">
                  <Building2 className="w-7 h-7" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                  Service 03
                </span>
                <h3 className="mt-1 text-xl font-bold text-[#0B1C39]">
                  Direct Admission Guidance
                </h3>
                <p className="mt-4 text-sm text-[#5C6B7F] leading-relaxed">
                  Guidance for eligible NEET-qualified aspirants seeking
                  admission in recognized private medical colleges and deemed
                  universities, subject to applicable admission rules, MCC
                  deemed-university procedures, and official merit norms.
                </p>
                <div className="mt-5 space-y-2.5">
                  <div className="flex items-start gap-2 text-sm text-[#0B1C39]">
                    <ShieldCheck className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                    <span>NEET Qualification Eligibility Verified</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm text-[#0B1C39]">
                    <ShieldCheck className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                    <span>Recognized Private &amp; Deemed Fee Transparency</span>
                  </div>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <Link
                  href="/contact?inquiry=medical"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#0D5EF4] hover:text-[#0A4BD0]"
                >
                  <span>Speak with Medical Counselor</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* 4. Covered Medical & Allied Healthcare Streams + Quota Distribution Chart */}
      <section className="py-16 md:py-20 bg-[#FAFCFF] border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <SectionHeading
              eyebrow="Programs Covered"
              title="Medical, AYUSH & Allied Healthcare Streams"
              highlight="Allied Healthcare"
            />
            <StaggerContainer className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {MEDICAL_PROGRAMS.map((prog) => (
                <StaggerItem
                  key={prog.code}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-3.5 hover:border-[#0D5EF4] transition-colors h-full"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1C39]">
                      {prog.code}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5C6B7F] leading-relaxed">
                      {prog.full}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>

          <DistributionChart
            eyebrow="Indicative Medical Quota Structure"
            title="Medical Quota Distribution"
            segments={MEDICAL_QUOTA_DISTRIBUTION}
            disclaimer="Disclaimer: These percentages are brochure-level indicative figures for general orientation and do not represent a universal official seat allocation applicable to every institution, state, or medical course."
          />
        </div>
      </section>

      <CtaBanner
        heading="Get Clarity on NEET-UG & Medical Counseling Rounds."
        description="Submit your medical admission profile or call our helpline to review MCC All India Quota, State Quota, and AYUSH AACCC options."
        primaryLabel="Start Medical Profiling"
        primaryHref="/admission-profiling"
        secondaryLabel="Medical Inquiry"
        secondaryHref="/contact?inquiry=medical"
      />
    </>
  );
}
