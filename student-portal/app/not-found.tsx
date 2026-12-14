import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import { mainSiteHref } from "@/lib/config/portal-config";

export default function NotFound() {
  return (
    <>
      <PageBanner title="Page Not Found" breadcrumbLabel="404" />
      <section className="py-20 bg-white text-center px-4">
        <div className="max-w-lg mx-auto">
          <div className="mx-auto w-20 h-20 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-6">
            <Compass className="w-10 h-10" />
          </div>
          <h2 className="text-4xl font-extrabold text-[#0B1C39]">404</h2>
          <p className="mt-2 text-lg font-bold text-[#0B1C39]">
            We couldn&apos;t find that page.
          </p>
          <p className="mt-2 text-sm text-[#5C6B7F]">
            Return to your Student Dashboard, explore Courses &amp; Test Papers,
            or visit the main DualEdge Careers website.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/student/dashboard"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Student Dashboard</span>
            </Link>
            <a
              href={mainSiteHref("/")}
              className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold px-7 py-3.5 rounded-full transition-colors"
            >
              <span>Main Website</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
