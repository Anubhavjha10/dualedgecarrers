"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, Globe, Phone, MessageCircle, Compass } from "lucide-react";
import { BRAND, CORE_SERVICES_LIST, NAV_ITEMS } from "@/lib/site-data";
import { mainSiteHref } from "@/lib/config/portal-config";

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative bg-[#05283B] text-white overflow-hidden">
      {/* Subtle geometric background accents matching reference theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
      >
        <svg
          className="w-full h-full"
          viewBox="0 0 1440 500"
          fill="none"
          preserveAspectRatio="none"
        >
          <circle cx="80" cy="95" r="42" stroke="white" strokeWidth="1.5" />
          <polygon points="1360,80 1400,130 1320,145" stroke="white" strokeWidth="1.5" />
          <circle cx="1320" cy="360" r="64" stroke="white" strokeWidth="1.5" />
          <path d="M1140 160 L1170 135 L1182 168 Z" stroke="white" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Top Footer Guidance Strip (replicates reference top bar styling) */}
      <div className="relative border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white/10 border border-white/15 shrink-0">
              <Compass className="w-6 h-6 text-[#60A5FA]" />
            </div>
            <div>
              <p className="text-lg sm:text-xl font-bold text-white leading-snug">
                {BRAND.supportingMessage}
              </p>
              <p className="text-sm text-slate-300 mt-0.5">
                Start structured admission profiling or speak directly with our counseling desk.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto lg:justify-end">
            <div className="flex items-center bg-white rounded-full p-1.5 pl-4 gap-3 shadow-md max-w-full">
              <span className="text-xs sm:text-sm font-semibold text-[#0B1C39] truncate">
                Helpline: {BRAND.helplines[0].display}
              </span>
              <a
                href={mainSiteHref("/admission-profiling")}
                className="inline-flex items-center justify-center bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-full transition-colors whitespace-nowrap"
              >
                Apply Now
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Brand Identity */}
          <div className="lg:col-span-4">
            <a
              href={mainSiteHref("/")}
              className="inline-flex items-center gap-3 bg-white rounded-xl px-3.5 py-2 shadow-sm"
            >
              <div className="relative w-12 h-12 shrink-0">
                <Image
                  src="/DEC-logo.png"
                  alt="DualEdge Careers Logo"
                  fill
                  sizes="48px"
                  className="object-contain"
                />
              </div>
              <div>
                <div className="text-base font-bold text-[#0B1C39] leading-tight">
                  {BRAND.name}
                </div>
                <div className="text-[11px] font-semibold text-[#0D5EF4]">
                  {BRAND.category}
                </div>
              </div>
            </a>

            <p className="mt-5 text-sm leading-relaxed text-slate-300 max-w-sm">
              {BRAND.shortDescription}
            </p>

            <div className="mt-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-blue-200">
              <span>{BRAND.tagline}</span>
            </div>
          </div>

          {/* Column 2: Quick Navigation Links */}
          <div className="lg:col-span-2">
            <h3 className="text-base font-bold text-white">Quick Links</h3>
            <div className="flex gap-1.5 mt-2 mb-5">
              <span className="w-5 h-0.5 bg-[#0D5EF4] rounded-full" />
              <span className="w-2 h-0.5 bg-[#0D5EF4]/60 rounded-full" />
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={mainSiteHref(item.href)}
                    className="hover:text-white hover:translate-x-0.5 inline-block transition-all"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  href="/courses"
                  className="hover:text-white hover:translate-x-0.5 inline-block transition-all"
                >
                  Courses &amp; Packages
                </Link>
              </li>
              <li>
                <Link
                  href="/test-papers"
                  className="hover:text-white hover:translate-x-0.5 inline-block transition-all"
                >
                  Test Papers &amp; Mocks
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="hover:text-white hover:translate-x-0.5 inline-block transition-all"
                >
                  Student Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Core Services */}
          <div className="lg:col-span-3">
            <h3 className="text-base font-bold text-white">Core Services</h3>
            <div className="flex gap-1.5 mt-2 mb-5">
              <span className="w-5 h-0.5 bg-[#0D5EF4] rounded-full" />
              <span className="w-2 h-0.5 bg-[#0D5EF4]/60 rounded-full" />
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {CORE_SERVICES_LIST.map((service) => (
                <li key={service} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0D5EF4] mt-2 shrink-0" />
                  <span>{service}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact & Helpline Information */}
          <div className="lg:col-span-3">
            <h3 className="text-base font-bold text-white">Contact Us</h3>
            <div className="flex gap-1.5 mt-2 mb-5">
              <span className="w-5 h-0.5 bg-[#0D5EF4] rounded-full" />
              <span className="w-2 h-0.5 bg-[#0D5EF4]/60 rounded-full" />
            </div>
            <ul className="space-y-4 text-sm text-slate-300">
              {BRAND.helplines.map((line) => (
                <li key={line.display} className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0D5EF4]/20 text-[#60A5FA] shrink-0 mt-0.5">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs text-slate-400">{line.label}</div>
                    <a
                      href={line.tel}
                      className="font-semibold text-white hover:text-[#60A5FA] transition-colors"
                    >
                      {line.display}
                    </a>
                    <div>
                      <a
                        href={line.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:text-emerald-200 mt-0.5"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp Chat</span>
                      </a>
                    </div>
                  </div>
                </li>
              ))}

              <li className="flex items-start gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0D5EF4]/20 text-[#60A5FA] shrink-0 mt-0.5">
                  <Globe className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs text-slate-400">Official Website</div>
                  <a
                    href={BRAND.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-white hover:text-[#60A5FA] transition-colors break-all"
                  >
                    {BRAND.website}
                  </a>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="relative border-t border-white/10 bg-[#041F2F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-300">
          <p className="text-center sm:text-left">
            © 2026 DualEdge Careers. All Rights Reserved.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white shadow transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
