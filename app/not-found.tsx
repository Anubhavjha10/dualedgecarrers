import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";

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
            Return to the DualEdge Careers homepage or start your Student
            Admission Profiling directly.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3.5 rounded-full transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/admission-profiling"
              className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold px-7 py-3.5 rounded-full transition-colors"
            >
              <span>Admission Profiling</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
