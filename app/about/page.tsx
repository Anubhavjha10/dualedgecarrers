import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  FileCheck2,
  ShieldCheck,
  Stethoscope,
  Target,
} from "lucide-react";
import { BRAND } from "@/lib/site-data";
import PageBanner from "@/components/sections/PageBanner";
import SectionHeading from "@/components/sections/SectionHeading";
import StatCardGrid from "@/components/sections/StatCardGrid";
import CtaBanner from "@/components/sections/CtaBanner";
import ScrollReveal from "@/components/motion/ScrollReveal";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about DualEdge Careers — our mission, vision, motive, approach to student guidance, and our Engineering, Medical, and Technical Education verticals.",
};

const WHY_CHOOSE = [
  {
    number: "01",
    title: "Structured Exam Calendars",
    description:
      "Clear tracking across national, premier private, and state-level engineering and medical entrance deadlines.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Zero-Error Form Desk",
    description:
      "Document checks, photograph formatting, category certificate guidance, and correction-window monitoring.",
    icon: FileCheck2,
  },
  {
    number: "03",
    title: "Parent-Transparent Counseling",
    description:
      "Honest seat-matrix understanding, budget alignment, and round-by-round counseling choice mapping.",
    icon: ShieldCheck,
  },
  {
    number: "04",
    title: "Pre-College Skill Edge",
    description:
      "Transitioning seamlessly from school exams to university readiness with Python, AI, Java, MATLAB, and VLSI.",
    icon: Code2,
  },
];

const VERTICALS = [
  {
    title: "Engineering Admissions",
    subtitle: "JEE • BITSAT • VITEEE • MET • State CETs",
    description:
      "Complete application management, JoSAA/CSAB/JAC Delhi counseling strategy, Freeze-Float-Slide clarity, and institutional quota guidance.",
    href: "/engineering-admissions",
    icon: Cpu,
    highlights: [
      "10+ Major Engineering Entrances Covered",
      "Document & Photo Specification Validation",
      "Branch & Campus Preference Mapping",
    ],
  },
  {
    title: "Medical Admissions",
    subtitle: "NEET-UG • MBBS • BDS • AYUSH • Allied Health",
    description:
      "End-to-end NTA NEET-UG form assistance, qualifying code checks, 15% AIQ & 85% State Quota counseling, and AACCC AYUSH guidance.",
    href: "/medical-admissions",
    icon: Stethoscope,
    highlights: [
      "Qualifying Code & Category Validation",
      "MCC Centralized & State Quota Guidance",
      "Cutoff Trend & Deemed University Mapping",
    ],
  },
  {
    title: "Technical Education",
    subtitle: "Python AI • Core Java • MATLAB • Superlog • GenAI",
    description:
      "Pre-college technical certification programs designed to build practical programming, numerical modeling, and hardware verification foundations.",
    icon: Code2,
    highlights: [
      "5 Industry-Oriented Pre-College Tracks",
      "Hands-On Foundations Before Semester 1",
      "Aligned with CSE, AI/ML, ECE & Core Branches",
    ],
  },
];

export default function AboutPage() {
  return (
    <>
      <PageBanner
        title="About Us"
        breadcrumbLabel="About Us"
        subtitle="Dedicated to Clarity, Protection & Early Edge for aspiring engineers, medical students, and their families."
      />

      {/* 1. Why Choose DualEdge Careers (01-04 cards matching about.jpeg) */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Why Choose DualEdge Careers"
            title="Built Around Student Clarity & Application Accuracy"
            highlight="Application Accuracy"
            description="Every critical milestone from form submission to college orientation is handled with structured discipline."
          />

          <StaggerContainer className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem
                  key={item.number}
                  className="relative theme-card rounded-xl pt-10 pb-8 px-6 text-center h-full"
                >
                  <span className="absolute top-0 left-5 bg-[#0D5EF4] text-white text-xs font-bold px-2.5 py-1 rounded-b-md">
                    {item.number}
                  </span>
                  <div className="mx-auto w-16 h-16 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-5">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1C39]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5C6B7F]">
                    {item.description}
                  </p>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* 2. Company Intro + Mission, Vision, Motive + Guidance Approach (matching about.jpeg split) */}
      <section className="py-14 md:py-20 bg-[#FAFCFF] border-y border-slate-100 overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left overlapping 2 photos */}
            <ScrollReveal variant="left" className="lg:col-span-6 relative">
              <div className="relative max-w-lg mx-auto py-4 px-4">
                <div
                  aria-hidden="true"
                  className="absolute right-10 top-0 w-24 h-24 border-t-[10px] border-r-[10px] border-[#0D5EF4] rounded-tr-[32px]"
                />
                <div
                  aria-hidden="true"
                  className="absolute left-10 bottom-0 w-24 h-24 border-b-[10px] border-l-[10px] border-[#0D5EF4] rounded-bl-[32px]"
                />
                <div className="grid grid-cols-12 gap-4 items-center relative z-10">
                  <div className="col-span-7">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-lg border-4 border-white">
                      <Image
                        src="/images/about-guidance.jpg"
                        alt="DualEdge Careers student guidance session"
                        fill
                        sizes="(max-width: 1024px) 60vw, 320px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                  <div className="col-span-5 pt-10">
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-lg border-4 border-white">
                      <Image
                        src="/images/hero-counseling.jpg"
                        alt="Academic counselor reviewing timelines with students"
                        fill
                        sizes="(max-width: 1024px) 40vw, 240px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right: Mission, Vision, Motive */}
            <ScrollReveal variant="right" delay={0.1} className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#0D5EF4]">
                About {BRAND.name}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl md:text-[36px] font-bold text-[#0B1C39] leading-tight">
                {BRAND.supportingMessage}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                DualEdge Careers is an education consultancy dedicated to helping
                engineering and medical aspirants navigate entrance examinations,
                application deadlines, counseling procedures, college selection,
                and pre-college technical skill development with structure and
                transparency.
              </p>

              <div className="mt-7 space-y-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1C39]">
                      Our Mission
                    </h3>
                    <p className="mt-1 text-sm text-[#5C6B7F] leading-relaxed">
                      Simplify complex multi-exam admission workflows and pair
                      counseling clarity with practical pre-college technical
                      skill building.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <Target className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1C39]">
                      Our Vision — &ldquo;{BRAND.tagline}&rdquo;
                    </h3>
                    <p className="mt-1 text-sm text-[#5C6B7F] leading-relaxed">
                      Ensure every aspiring engineer and medical student has
                      access to a structured roadmap, timely entrance alerts, and
                      informed admission guidance.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1C39]">
                      Our Motive — &ldquo;Clarity, Protection &amp; Early Edge.&rdquo;
                    </h3>
                    <p className="mt-1 text-sm text-[#5C6B7F] leading-relaxed">
                      Help students and parents reduce administrative stress,
                      avoid application errors, and make informed academic
                      decisions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link
                  href="/admission-profiling"
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                >
                  <span>Start Student Admission Profiling</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 3. Brochure Insights */}
      <StatCardGrid
        eyebrow="Consultancy Overview"
        title="Key Brochure Figures & Reach"
        highlight="Key Brochure"
      />

      {/* 4. Our Approach + 3 Service Verticals */}
      <section className="py-16 md:py-20 bg-[#FAFCFF] border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Three Specialized Verticals"
            title="Engineering, Medical & Technical Education"
            highlight="Technical Education"
            description="Our approach begins with individualized student profiling, followed by disciplined form execution, strategic counseling, and pre-college skill readiness."
          />

          <StaggerContainer className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-7">
            {VERTICALS.map((v) => {
              const Icon = v.icon;
              return (
                <StaggerItem
                  key={v.title}
                  className="theme-card rounded-2xl p-7 flex flex-col justify-between h-full"
                >
                  <div>
                    <div className="w-14 h-14 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-5">
                      <Icon className="w-7 h-7" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                      {v.subtitle}
                    </p>
                    <h3 className="mt-1.5 text-xl font-bold text-[#0B1C39]">
                      {v.title}
                    </h3>
                    <p className="mt-3 text-sm text-[#5C6B7F] leading-relaxed">
                      {v.description}
                    </p>

                    <ul className="mt-5 space-y-2.5">
                      {v.highlights.map((pt) => (
                        <li
                          key={pt}
                          className="flex items-start gap-2.5 text-sm text-[#0B1C39]"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {"href" in v && v.href && (
                    <div className="mt-7 pt-4 border-t border-slate-100">
                      <Link
                        href={v.href}
                        className="inline-flex items-center gap-2 text-sm font-bold text-[#0D5EF4] hover:text-[#0A4BD0]"
                      >
                        <span>Explore {v.title}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  )}
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
