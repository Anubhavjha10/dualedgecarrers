import React from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import AdmissionProfilingForm from "@/components/forms/AdmissionProfilingForm";
import ScrollReveal from "@/components/motion/ScrollReveal";

export const metadata: Metadata = {
  title: "Student Admission Profiling",
  description:
    "Complete the structured DualEdge Careers Student Admission Profiling form covering candidate particulars, academic background, target entrance exams, services, certifications, and budget preferences.",
};

export default function AdmissionProfilingPage() {
  return (
    <>
      <PageBanner
        title="Student Admission Profiling"
        breadcrumbLabel="Admission Profiling"
        subtitle="Structured 6-section intake profile for personalized Engineering, Medical, and Pre-College Technical Guidance."
      />

      <section className="py-12 md:py-16 bg-[#FAFCFF]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="up">
            <div className="mb-8 flex items-center gap-3 rounded-2xl bg-white border border-slate-200 px-5 py-4 text-xs sm:text-sm text-[#5C6B7F] shadow-sm">
              <ShieldCheck className="w-5 h-5 text-[#0D5EF4] shrink-0" />
              <span>
                <strong className="text-[#0B1C39]">Frontend Evaluation Mode:</strong>{" "}
                Your entries are validated locally in your browser to preview your
                complete admission profile. No personal student records are sent
                or stored externally.
              </span>
            </div>

            <AdmissionProfilingForm />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
