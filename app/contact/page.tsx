import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Globe, MessageCircle, Phone } from "lucide-react";
import { BRAND } from "@/lib/site-data";
import PageBanner from "@/components/sections/PageBanner";
import ContactInquiryForm from "@/components/forms/ContactInquiryForm";
import ScrollReveal from "@/components/motion/ScrollReveal";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Connect with DualEdge Careers for Engineering Admissions, Medical Admissions, and Technical Certifications via our helplines 82871 14669 and 9891985714.",
};

export default function ContactPage() {
  return (
    <>
      <PageBanner
        title="Contact Us"
        breadcrumbLabel="Contact Us"
        subtitle="Connect directly with our education consultancy helplines for Engineering, Medical, and Pre-College Technical Guidance."
      />

      {/* Main Contact Section replicating Contact.jpeg layout */}
      <section className="py-16 md:py-22 bg-white overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Column: Advisor Portrait + 3 Overlapping Royal Blue Contact Cards */}
            <ScrollReveal variant="left" className="lg:col-span-6">
              <div className="relative max-w-xl mx-auto lg:mx-0">
                <div className="relative aspect-[4/3] sm:aspect-square max-h-[420px] w-full rounded-2xl overflow-hidden shadow-md bg-slate-100">
                  <Image
                    src="/images/contact-advisor.jpg"
                    alt="DualEdge Careers student helpline advisor"
                    fill
                    sizes="(max-width: 1024px) 100vw, 540px"
                    className="object-cover"
                  />
                </div>

                {/* 3 Overlapping #0D5EF4 Blue Contact Cards matching Contact.jpeg */}
                <div className="relative z-10 -mt-14 sm:-mt-16 px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* Primary Helpline */}
                  <div className="rounded-xl bg-[#0D5EF4] text-white p-5 text-center shadow-lg shadow-[#0D5EF4]/25 flex flex-col items-center justify-between">
                    <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center mb-3">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-blue-100">
                        Primary Helpline
                      </div>
                      <a
                        href={BRAND.helplines[0].tel}
                        className="mt-1 block text-sm font-extrabold hover:underline"
                      >
                        {BRAND.helplines[0].display}
                      </a>
                    </div>
                    <a
                      href={BRAND.helplines[0].whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold bg-white/15 hover:bg-white/25 px-3 py-1 rounded-full transition-colors"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {/* Alternate Helpline */}
                  <div className="rounded-xl bg-[#0D5EF4] text-white p-5 text-center shadow-lg shadow-[#0D5EF4]/25 flex flex-col items-center justify-between">
                    <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center mb-3">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-blue-100">
                        Alternate Helpline
                      </div>
                      <a
                        href={BRAND.helplines[1].tel}
                        className="mt-1 block text-sm font-extrabold hover:underline"
                      >
                        {BRAND.helplines[1].display}
                      </a>
                    </div>
                    <a
                      href={BRAND.helplines[1].whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold bg-white/15 hover:bg-white/25 px-3 py-1 rounded-full transition-colors"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {/* Official Website */}
                  <div className="rounded-xl bg-[#0D5EF4] text-white p-5 text-center shadow-lg shadow-[#0D5EF4]/25 flex flex-col items-center justify-between">
                    <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center mb-3">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-blue-100">
                        Official Website
                      </div>
                      <a
                        href={BRAND.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block text-xs font-extrabold hover:underline break-all"
                      >
                        {BRAND.website}
                      </a>
                    </div>
                    <Link
                      href="/admission-profiling"
                      className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold bg-white/15 hover:bg-white/25 px-3 py-1 rounded-full transition-colors"
                    >
                      <span>Profiling</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Column: Admission Inquiry Form */}
            <ScrollReveal variant="right" delay={0.1} className="lg:col-span-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="relative w-11 h-11 rounded-lg border border-slate-200 overflow-hidden bg-white shrink-0">
                  <Image
                    src="/DEC-logo.png"
                    alt="DualEdge Careers Logo"
                    fill
                    sizes="44px"
                    className="object-contain"
                  />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                    {BRAND.name} Desk
                  </p>
                  <p className="text-xs text-[#5C6B7F]">{BRAND.tagline}</p>
                </div>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1C39]">
                Reach Out for Admission Guidance
              </h2>
              <p className="mt-2 mb-6 text-sm text-[#5C6B7F] leading-relaxed">
                Select your area of interest — Engineering Admissions, Medical
                Admissions, or Technical Certifications — or message us directly
                on WhatsApp.
              </p>

              <Suspense
                fallback={
                  <div className="h-64 rounded-2xl bg-[#F3F6FA] animate-pulse" />
                }
              >
                <ContactInquiryForm />
              </Suspense>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </>
  );
}
