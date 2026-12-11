import React from "react";
import Link from "next/link";
import { ChevronsRight } from "lucide-react";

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
    <section className="bg-[#F7FAFF] border-b border-slate-200/80 py-5 sm:py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-1.5">
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C6B7F]"
        >
          <Link
            href="/"
            className="text-[#0D5EF4] hover:underline transition-colors"
          >
            Home
          </Link>
          <ChevronsRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-[#0B1C39]">{breadcrumbLabel}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1C39] tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#5C6B7F] max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
