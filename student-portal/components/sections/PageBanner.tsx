import React from "react";
import { ChevronRight } from "lucide-react";
import { mainSiteHref } from "@/lib/config/portal-config";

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
    <section className="bg-gradient-to-b from-[#F5F8FF] to-white border-b border-slate-200/70 py-5 sm:py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C6B7F]"
        >
          <a
            href={mainSiteHref("/")}
            className="text-[#0D5EF4] hover:underline transition-colors"
          >
            Home
          </a>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-[#0B1C39]">{breadcrumbLabel}</span>
        </nav>

        <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0B1C39] tracking-tight">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-1.5 text-xs sm:text-sm text-[#5C6B7F] max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
