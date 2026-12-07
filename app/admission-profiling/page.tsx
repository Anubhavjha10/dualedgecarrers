import React from "react";
import type { Metadata } from "next";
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
            <AdmissionProfilingForm />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
