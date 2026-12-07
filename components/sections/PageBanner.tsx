import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronsRight } from "lucide-react";
import ScrollReveal from "@/components/motion/ScrollReveal";

interface PageBannerProps {
  title: string;
  breadcrumbLabel: string;
  subtitle?: string;
}

export default function PageBanner({
  title,
  breadcrumbLabel,
  subtitle,
}: PageBannerProps) {
  return (
    <section className="relative bg-[#05283B] overflow-hidden py-16 md:py-22">
      {/* Subtle campus background image */}
      <Image
        src="/images/banner-campus.jpg"
        alt="Students preparing for admissions"
        fill
        sizes="100vw"
        className="object-cover opacity-20"
        priority
      />
      {/* Deep teal gradient overlay matching reference */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#05283B]/95 via-[#062E44]/85 to-[#05283B]/95"
      />

      {/* Signature left and right blue organic curve SVGs from reference */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-44 w-24 text-[#0D5EF4]/80 hidden sm:block"
        viewBox="0 0 100 180"
        fill="none"
      >
        <path
          d="M-10 10 C40 30, 10 85, 55 110 C85 126, 30 160, -10 175"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M-15 35 C25 55, 5 95, 38 118 C60 132, 20 155, -15 168"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.45"
          fill="none"
        />
      </svg>

      <svg
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-44 w-36 text-[#0D5EF4] hidden sm:block"
        viewBox="0 0 140 180"
        fill="none"
      >
        <path
          d="M35 180 C45 120, 95 140, 100 88 C104 42, 130 30, 145 10"
          stroke="currentColor"
          strokeWidth="3"
          fill="none"
        />
      </svg>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <ScrollReveal variant="up" duration={0.65} immediate>
          <h1 className="text-3xl sm:text-4xl md:text-[42px] font-bold text-white tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}
          <nav
            aria-label="Breadcrumb"
            className="mt-4 inline-flex items-center justify-center gap-2 text-sm font-medium"
          >
            <Link
              href="/"
              className="text-[#60A5FA] hover:text-white transition-colors"
            >
              Home
            </Link>
            <ChevronsRight className="w-4 h-4 text-slate-400" />
            <span className="text-white">{breadcrumbLabel}</span>
          </nav>
        </ScrollReveal>
      </div>
    </section>
  );
}
