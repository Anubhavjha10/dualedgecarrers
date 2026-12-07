import React from "react";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { BRAND } from "@/lib/site-data";
import ScrollReveal from "@/components/motion/ScrollReveal";

interface CtaBannerProps {
  eyebrow?: string;
  heading?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export default function CtaBanner({
  eyebrow = BRAND.tagline,
  heading = "Take the First Step Towards Your Future.",
  description = "Complete your Student Admission Profiling or connect with our counseling helpline for a structured engineering, medical, or pre-college certification roadmap.",
  primaryLabel = "Apply for Admission Guidance",
  primaryHref = "/admission-profiling",
  secondaryLabel = "Contact Counseling Desk",
  secondaryHref = "/contact",
}: CtaBannerProps) {
  return (
    <section className="py-16 md:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal variant="scale" duration={0.72}>
          <div className="relative rounded-3xl bg-[#05283B] overflow-hidden px-6 py-12 sm:px-12 sm:py-14 lg:px-16">
          {/* Subtle blue decorative circles matching reference */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 w-64 h-64 rounded-full bg-[#0D5EF4]/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -bottom-16 w-56 h-56 rounded-full bg-[#0D5EF4]/15 blur-2xl"
          />

          <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <span className="inline-block text-xs sm:text-sm font-semibold text-[#60A5FA] uppercase tracking-wider">
                {eyebrow}
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight">
                {heading}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                {description}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-200">
                {BRAND.helplines.map((line) => (
                  <a
                    key={line.display}
                    href={line.tel}
                    className="inline-flex items-center gap-1.5 hover:text-[#60A5FA] transition-colors font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#60A5FA]" />
                    <span>{line.display}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <Link
                href={primaryHref}
                className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-lg shadow-[#0D5EF4]/25 transition-all"
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href={secondaryHref}
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold px-6 py-3.5 rounded-full transition-colors"
              >
                <span>{secondaryLabel}</span>
              </Link>
            </div>
          </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
