import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  Cpu,
  FileCheck2,
  GraduationCap,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Target,
  Users,
} from "lucide-react";
import { BRAND, HOMEPAGE_SERVICE_CARDS } from "@/lib/site-data";
import SectionHeading from "@/components/sections/SectionHeading";
import StatCardGrid from "@/components/sections/StatCardGrid";
import HomepagePlatformSections from "@/components/sections/HomepagePlatformSections";
import CtaBanner from "@/components/sections/CtaBanner";
import ScrollReveal from "@/components/motion/ScrollReveal";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import AnimatedCounter from "@/components/motion/AnimatedCounter";

const CORE_PILLARS = [
  {
    number: "01",
    title: "Structured Exam Roadmap",
    description:
      "Clear exam calendars and eligibility mapping across national, private, and state entrance tests.",
    icon: CalendarClock,
  },
  {
    number: "02",
    title: "Entrance Form Desk",
    description:
      "Verified application filing, photo specification checks, and deadline alerts so no form is missed.",
    icon: FileCheck2,
  },
  {
    number: "03",
    title: "Counseling Strategy",
    description:
      "Informed preference order planning across JoSAA, CSAB, JAC Delhi, MCC, and state portals.",
    icon: Compass,
  },
  {
    number: "04",
    title: "Pre-College Technical Edge",
    description:
      "Industry-oriented Python, AI, Java, MATLAB, and VLSI verification training before college begins.",
    icon: Code2,
  },
];

const SERVICE_ICONS = {
  cpu: Cpu,
  stethoscope: Stethoscope,
  code: Code2,
  filecheck: FileCheck2,
  compass: Compass,
  building: Building2,
};

const PROCESS_STEPS = [
  {
    step: "Step 01",
    title: "Student Admission Profiling",
    description:
      "Evaluate your academic marks, stream (PCM/PCB/PCMB), target exams, and family budget preferences.",
    icon: ClipboardCheck,
  },
  {
    step: "Step 02",
    title: "Form Desk & Deadline Protection",
    description:
      "Complete error-free entrance registrations, category validation, and timely correction window tracking.",
    icon: ShieldCheck,
  },
  {
    step: "Step 03",
    title: "Counseling & Technical Readiness",
    description:
      "Execute round-by-round counseling decisions and build pre-college AI & coding skills early.",
    icon: GraduationCap,
  },
];

export default function HomePage() {
  return (
    <>
      {/* 1. HERO SECTION — Replicates Home.jpeg dark teal hero + angled white-framed photo + floating badges */}
      <section className="relative bg-[#05283B] text-white overflow-hidden">
        {/* Subtle geometric dotted / line accents matching Home.jpeg */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
        >
          <svg
            className="w-full h-full"
            viewBox="0 0 1440 680"
            fill="none"
            preserveAspectRatio="none"
          >
            <circle cx="90" cy="110" r="140" stroke="#0D5EF4" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="1330" cy="560" r="180" stroke="#60A5FA" strokeWidth="1" strokeDasharray="4 6" />
            <path
              d="M380 40 C420 120, 350 200, 410 280"
              stroke="#0D5EF4"
              strokeWidth="1.5"
              strokeOpacity="0.45"
            />
          </svg>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Hero Left Copy */}
            <div className="lg:col-span-6">
              <ScrollReveal variant="fade" delay={0.05} duration={0.6} immediate>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-semibold text-[#60A5FA] mb-5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{BRAND.name} • {BRAND.category}</span>
                </div>
              </ScrollReveal>

              <ScrollReveal variant="up" delay={0.12} duration={0.75} immediate>
                <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-extrabold leading-[1.15] tracking-tight text-white">
                  Strategic Admissions{" "}
                  <span className="text-[#2F80FF]">Guidance</span> for Engineering
                  &amp; Medical Aspirants
                </h1>
              </ScrollReveal>

              <ScrollReveal variant="fade" delay={0.22} duration={0.75} immediate>
                <p className="mt-5 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                  {BRAND.supportingMessage} We help students and parents navigate
                  entrance examinations, application deadlines, counseling
                  procedures, college selection, and pre-college technical skill
                  development — with{" "}
                  <strong className="text-white font-semibold">
                    {BRAND.tagline}
                  </strong>
                </p>
              </ScrollReveal>

              {/* CTA Buttons matching Home.jpeg pill styling */}
              <ScrollReveal variant="scale" delay={0.3} duration={0.65} immediate>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href="/admission-profiling"
                    className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-lg shadow-[#0D5EF4]/30 transition-all"
                  >
                    <span>Start Your Admission Journey</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <a
                    href="#services"
                    className="inline-flex items-center gap-2 bg-transparent hover:bg-white/10 border border-white/35 text-white text-sm font-semibold px-7 py-3.5 rounded-full transition-colors"
                  >
                    <span>Explore Our Services</span>
                  </a>
                </div>
              </ScrollReveal>

              {/* Compact Trust & Helpline Strip */}
              <ScrollReveal variant="fade" delay={0.38} duration={0.65} immediate>
                <div className="mt-9 pt-6 border-t border-white/10 flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#0D5EF4]/25 text-[#60A5FA] shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        <AnimatedCounter value="38 Lakh+" /> Aspirants
                      </div>
                      <div className="text-xs text-slate-300">
                        Brochure-cited annual exam ecosystem
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-300 shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs text-slate-300">
                        Dedicated Helplines
                      </div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <a
                          href={BRAND.helplines[0].tel}
                          className="hover:text-[#60A5FA] transition-colors"
                        >
                          {BRAND.helplines[0].display}
                        </a>
                        <span className="text-slate-500">/</span>
                        <a
                          href={BRAND.helplines[1].tel}
                          className="hover:text-[#60A5FA] transition-colors"
                        >
                          {BRAND.helplines[1].display}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Hero Right Framed Image + Floating White Cards (matching Home.jpeg) */}
            <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
              <ScrollReveal
                variant="right"
                delay={0.18}
                duration={0.85}
                immediate
                className="relative w-full max-w-[540px]"
              >
                {/* Blue organic accent frame behind image */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-3 rounded-[28px] bg-gradient-to-tr from-[#0D5EF4]/40 via-[#0D5EF4]/10 to-transparent blur-sm"
                />

                <div className="relative rounded-[24px] overflow-hidden border-4 border-white/15 shadow-2xl bg-[#0B1C39] aspect-[4/3]">
                  <Image
                    src="/images/hero-counseling.jpg"
                    alt="DualEdge Careers admission counselor guiding engineering and medical aspirants"
                    fill
                    sizes="(max-width: 1024px) 100vw, 540px"
                    className="object-cover"
                    priority
                  />
                </div>

                {/* Floating Stat Pill Top-Left */}
                <div className="hidden sm:flex items-center gap-3 absolute -left-5 top-10 bg-white text-[#0B1C39] rounded-2xl px-4 py-3 shadow-[0_14px_32px_rgba(5,40,59,0.28)] border border-slate-100">
                  <div className="w-10 h-10 rounded-full bg-[#0D5EF4] text-white flex items-center justify-center shrink-0">
                    <Target className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-extrabold leading-none">
                      Zero Missed
                    </div>
                    <div className="text-[11px] font-semibold text-[#5C6B7F] mt-0.5">
                      Opportunities Goal
                    </div>
                  </div>
                </div>

                {/* Floating Stat Pill Bottom-Right */}
                <div className="hidden sm:flex items-center gap-3 absolute -right-4 -bottom-5 bg-white text-[#0B1C39] rounded-2xl px-4 py-3 shadow-[0_14px_32px_rgba(5,40,59,0.28)] border border-slate-100">
                  <div className="w-10 h-10 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base font-extrabold leading-none">
                      3 Verticals
                    </div>
                    <div className="text-[11px] font-semibold text-[#5C6B7F] mt-0.5">
                      Engg • Medical • Tech
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-CARD NUMBERED FEATURES STRIP — Replicates "One Platform Many Course" 01-04 cards */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Our Core Framework"
            title="Clarity, Protection & Early Edge"
            highlight="Early Edge"
            description="A structured four-pillar support system built to safeguard every application and empower informed academic choices."
          />

          <StaggerContainer className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CORE_PILLARS.map((item) => {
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

      {/* 3. INTRODUCTION, VISION & MOTIVE — Replicates overlapping 2-photo + blue L-bracket layout */}
      <section className="py-14 md:py-20 bg-[#FAFCFF] border-y border-slate-100 overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left: Layered 2 Photos with Blue L-Shaped Corner Brackets */}
            <ScrollReveal variant="left" className="lg:col-span-6 relative">
              <div className="relative max-w-lg mx-auto py-4 px-4">
                {/* Top-right blue curved bracket */}
                <div
                  aria-hidden="true"
                  className="absolute right-10 top-0 w-24 h-24 border-t-[10px] border-r-[10px] border-[#0D5EF4] rounded-tr-[32px]"
                />
                {/* Bottom-left blue curved bracket */}
                <div
                  aria-hidden="true"
                  className="absolute left-10 bottom-0 w-24 h-24 border-b-[10px] border-l-[10px] border-[#0D5EF4] rounded-bl-[32px]"
                />

                <div className="grid grid-cols-12 gap-4 items-center relative z-10">
                  <div className="col-span-7">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-lg border-4 border-white">
                      <Image
                        src="/images/students-study.jpg"
                        alt="Students preparing for engineering and medical entrance examinations"
                        fill
                        sizes="(max-width: 1024px) 60vw, 320px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                  <div className="col-span-5 pt-10">
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-lg border-4 border-white">
                      <Image
                        src="/images/about-guidance.jpg"
                        alt="Counselor advising students on university deadlines"
                        fill
                        sizes="(max-width: 1024px) 40vw, 240px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right: Problem Statement, Our Vision & Our Motive */}
            <ScrollReveal variant="right" delay={0.1} className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#0D5EF4]">
                Why DualEdge Careers
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl md:text-[36px] font-bold text-[#0B1C39] leading-tight">
                Bridging the Gap Between Aspirations and Admissions
              </h2>

              <p className="mt-4 text-sm sm:text-base text-[#5C6B7F] leading-relaxed">
                Every year, millions of students pursue engineering and medical
                careers. Yet many miss valuable opportunities because of
                complicated application processes, university-specific deadlines
                and counseling procedures. Across India&apos;s{" "}
                <strong className="text-[#0B1C39]">38 Lakh+ aspirant</strong>{" "}
                ecosystem (brochure estimate), timely administrative execution is
                just as critical as exam preparation.
              </p>

              {/* Vision & Motive rows matching reference mission items */}
              <div className="mt-7 space-y-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <Target className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1C39]">
                      Our Vision — &ldquo;Zero Missed Opportunities.&rdquo;
                    </h3>
                    <p className="mt-1 text-sm text-[#5C6B7F] leading-relaxed">
                      Ensure every aspiring engineer and medical student has
                      access to a structured roadmap, timely entrance alerts and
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
                      avoid application errors and make informed academic
                      decisions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                >
                  <span>Discover More About Us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 4. BROCHURE STATISTICS SECTION — Replicates 4 dashed-border achievement cards */}
      <StatCardGrid
        eyebrow="Brochure Highlights"
        title="Key Figures & Service Structure"
        highlight="Service Structure"
      />

      {/* 5. CORE SERVICE CATEGORIES GRID — Replicates 6 clean cards with icon, summary & route link */}
      <section
        id="services"
        className="py-16 md:py-20 bg-[#FAFCFF] border-t border-slate-100"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Core Service Categories"
            title="Comprehensive Guidance Across Every Stage"
            highlight="Every Stage"
            description="Explore our specialized admission verticals, form filing support, counseling strategy, and pre-college technical certifications."
          />

          <StaggerContainer className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {HOMEPAGE_SERVICE_CARDS.map((card) => {
              const Icon = SERVICE_ICONS[card.iconKey];
              return (
                <StaggerItem key={card.title}>
                  <Link
                    href={card.href}
                    className="group theme-card rounded-2xl p-7 flex flex-col justify-between h-full"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <div className="w-13 h-13 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] group-hover:bg-[#0D5EF4] group-hover:text-white flex items-center justify-center transition-colors">
                          <Icon className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-[#0B1C39]">
                          {card.tag}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-[#0B1C39] group-hover:text-[#0D5EF4] transition-colors">
                        {card.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#5C6B7F]">
                        {card.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-bold text-[#0D5EF4]">
                      <span>Explore Service</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* 6. WORKING PROCESS DARK TEAL BAND — Replicates "How Does It Work" rotated blue diamonds */}
      <section className="relative bg-[#05283B] text-white py-16 md:py-22 overflow-hidden">
        <Image
          src="/images/banner-campus.jpg"
          alt="Academic planning workshop"
          fill
          sizes="100vw"
          className="object-cover opacity-10"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Working Process"
            title="How DualEdge Careers Guides You"
            highlight="Guides You"
            light
          />

          <StaggerContainer className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-10 relative">
            {PROCESS_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <StaggerItem
                  key={item.title}
                  className="relative flex flex-col items-center text-center px-4"
                >
                  {/* Rotated Blue Diamond Badge matching Home.jpeg */}
                  <div className="relative mb-8">
                    <div className="w-20 h-20 rounded-2xl bg-[#0D5EF4] rotate-45 flex items-center justify-center shadow-lg shadow-[#0D5EF4]/30">
                      <Icon className="w-8 h-8 text-white -rotate-45" />
                    </div>
                    <span className="absolute -top-2 -right-3 bg-white text-[#0B1C39] text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shadow">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2.5 text-sm text-slate-300 leading-relaxed max-w-xs">
                    {item.description}
                  </p>

                  {/* Connector arrow on desktop between cards */}
                  {idx < PROCESS_STEPS.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="hidden md:block absolute top-8 -right-6 text-[#60A5FA]/50"
                    >
                      <ArrowRight className="w-7 h-7" />
                    </div>
                  )}
                </StaggerItem>
              );
            })}
          </StaggerContainer>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#60A5FA]" />
              Dedicated Form Desk Support
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#60A5FA]" />
              Transparent Counseling Strategy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#60A5FA]" />
              Pre-College AI &amp; Coding Edge
            </span>
          </div>
        </div>
      </section>

      {/* 7. PLATFORM EXPANSION SECTIONS (Courses, Admission Application, Mock Tests, How It Works, Student Portal CTA) */}
      <HomepagePlatformSections />

      {/* 8. FINAL CTA SECTION */}
      <CtaBanner />
    </>
  );
}
