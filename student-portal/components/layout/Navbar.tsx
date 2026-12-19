"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Phone, ShoppingCart, X, ArrowRight } from "lucide-react";
import { BRAND, NAV_ITEMS } from "@/lib/site-data";
import { mainSiteHref } from "@/lib/config/portal-config";
import { usePlatform } from "@/lib/context/PlatformContext";

const PORTAL_LOCAL_PATHS = new Set(["/courses", "/test-papers", "/login"]);

const SERVICE_DROPDOWN_LINKS = [
  {
    label: "Engineering Admissions",
    href: "/engineering-admissions",
    description: "JEE, BITSAT, VITEEE, JoSAA & State CETs",
  },
  {
    label: "Medical Admissions",
    href: "/medical-admissions",
    description: "NEET-UG, MCC, State & AYUSH Counseling",
  },
  {
    label: "Technical Certifications",
    href: "/technical-certifications",
    description: "Python AI, Java, MATLAB, Superlog & GenAI",
  },
  {
    label: "Courses & Packages",
    href: "/courses",
    description: "Preparation tracks & bundled programs",
  },
  {
    label: "Test Papers & Mock Tests",
    href: "/test-papers",
    description: "Free diagnostic & exam-ready mock papers",
  },
  {
    label: "Student Portal Login",
    href: "/login",
    description: "Track admissions, courses & test results",
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const { cart } = usePlatform();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isServiceRoute =
    pathname === "/engineering-admissions" ||
    pathname === "/medical-admissions" ||
    pathname === "/technical-certifications";

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled
          ? "bg-white/95 backdrop-blur-md border-slate-200/80 shadow-[0_8px_28px_rgba(11,28,57,0.08)]"
          : "bg-white border-slate-100 shadow-[0_2px_16px_rgba(11,28,57,0.04)]"
      }`}
    >
      <div className="relative flex items-center justify-between w-full h-20 pl-4 sm:pl-6 lg:pl-8 xl:pl-12 pr-0">
        {/* Left: Official Brand Logo + Services Quick Trigger */}
        <div className="flex items-center gap-5 shrink-0">
          <a
            href={mainSiteHref("/")}
            className="flex items-center gap-2.5 py-1.5 group focus:outline-none"
            aria-label="DualEdge Careers Home"
          >
            <div className="relative h-14 w-14 sm:h-15 sm:w-15 shrink-0 overflow-hidden rounded-lg bg-white">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers Official Logo"
                fill
                sizes="60px"
                className="object-contain"
                priority
              />
            </div>
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-[17px] font-bold tracking-tight text-[#0B1C39] group-hover:text-[#0D5EF4] transition-colors">
                DualEdge Careers
              </span>
              <span className="text-[11px] font-medium text-[#5C6B7F]">
                Zero Missed Opportunities.
              </span>
            </div>
          </a>

          {/* Services Quick Dropdown (mirrors Category trigger in reference) */}
          <div
            className="relative hidden xl:block pl-4 border-l border-slate-200"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setServicesOpen((prev) => !prev)}
              className={`flex items-center gap-1.5 text-sm font-semibold py-2 px-2.5 rounded-lg transition-colors ${
                isServiceRoute
                  ? "text-[#0D5EF4] bg-[#EFF7FF]"
                  : "text-[#0B1C39] hover:text-[#0D5EF4] hover:bg-slate-50"
              }`}
              aria-expanded={servicesOpen}
            >
              <span className="grid grid-cols-2 gap-0.5 w-3.5 h-3.5">
                <span className="rounded-[1px] border border-current" />
                <span className="rounded-[1px] border border-current" />
                <span className="rounded-[1px] border border-current" />
                <span className="rounded-[1px] border border-current" />
              </span>
              <span>Services</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {servicesOpen && (
              <div className="absolute left-4 top-full pt-2 w-72 z-50">
                <div className="bg-white rounded-xl border border-slate-100 shadow-[0_18px_40px_rgba(11,28,57,0.12)] p-2">
                  {SERVICE_DROPDOWN_LINKS.map((item) => {
                    const active = pathname === item.href;
                    const itemClasses = `block rounded-lg px-3.5 py-2.5 transition-colors ${
                      active
                        ? "bg-[#EFF7FF] text-[#0D5EF4]"
                        : "hover:bg-slate-50 text-[#0B1C39]"
                    }`;
                    if (PORTAL_LOCAL_PATHS.has(item.href)) {
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setServicesOpen(false)}
                          className={itemClasses}
                        >
                          <div className="text-sm font-semibold">{item.label}</div>
                          <div className="text-xs text-[#5C6B7F] mt-0.5">
                            {item.description}
                          </div>
                        </Link>
                      );
                    }
                    return (
                      <a
                        key={item.href}
                        href={mainSiteHref(item.href)}
                        onClick={() => setServicesOpen(false)}
                        className={itemClasses}
                      >
                        <div className="text-sm font-semibold">{item.label}</div>
                        <div className="text-xs text-[#5C6B7F] mt-0.5">
                          {item.description}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Primary Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex flex-1 items-center justify-center gap-1 xl:gap-2 mx-4"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? false
                : pathname.startsWith(item.href);

            return (
              <a
                key={item.href}
                href={mainSiteHref(item.href)}
                className={`relative px-2.5 xl:px-3 py-2 text-[13.5px] xl:text-[14px] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-[#0D5EF4]"
                    : "text-[#0B1C39] hover:text-[#0D5EF4]"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-2.5 right-2.5 -bottom-0.5 h-[2.5px] rounded-full bg-[#0D5EF4]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right: Cart Indicator + Signature Diagonal Blue Wedge (flush to right viewport edge) + Mobile Toggle */}
        <div className="flex items-center h-full shrink-0">
          <Link
            href="/checkout"
            aria-label={`Shopping cart (${cart.length} items)`}
            className="hidden md:inline-flex relative items-center justify-center w-10 h-10 mr-2.5 rounded-lg border border-slate-200 text-[#0B1C39] hover:border-[#0D5EF4] hover:text-[#0D5EF4] transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            {cart.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D5EF4] text-white text-[10px] font-extrabold flex items-center justify-center">
                {cart.length}
              </span>
            )}
          </Link>

          {/* Tablet Menu Toggle (placed left of blue wedge so blue panel touches right edge) */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="hidden md:inline-flex lg:hidden items-center justify-center w-10 h-10 mr-3 rounded-lg border border-slate-200 text-[#0B1C39] hover:bg-slate-50 transition-colors"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="hidden md:flex items-center gap-3.5 h-full bg-[#0D5EF4] nav-diagonal-wedge pl-10 pr-5 lg:pr-7 xl:pr-9 text-white">
            <a
              href={BRAND.helplines[0].tel}
              className="hidden xl:flex items-center gap-1.5 text-xs font-semibold text-white/95 hover:text-white transition-colors"
              title={`Call ${BRAND.helplines[0].display}`}
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-white/15">
                <Phone className="w-3.5 h-3.5" />
              </span>
              <span className="leading-tight">
                <span className="block text-[10px] text-blue-100 uppercase tracking-wider">
                  Helpline
                </span>
                <span>{BRAND.helplines[0].display}</span>
              </span>
            </a>

            <a
              href={mainSiteHref("/admission-profiling")}
              className="inline-flex items-center gap-1.5 bg-white text-[#0B1C39] hover:bg-blue-50 text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full shadow-sm transition-all whitespace-nowrap"
            >
              <span>Apply Now</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#0D5EF4]" />
            </a>
          </div>

          {/* Mobile Controls (< md) */}
          <div className="flex items-center gap-2 md:hidden pr-4 pl-3">
            <Link
              href="/checkout"
              aria-label={`Shopping cart (${cart.length} items)`}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-[#0B1C39]"
            >
              <ShoppingCart className="w-4 h-4" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D5EF4] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </Link>
            <a
              href={mainSiteHref("/admission-profiling")}
              className="inline-flex items-center gap-1 bg-[#0D5EF4] text-white text-xs font-bold px-3.5 py-2 rounded-full whitespace-nowrap"
            >
              Apply Now
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#0B1C39] hover:bg-slate-50 transition-colors"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-4 shadow-lg">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? false
                  : pathname.startsWith(item.href);

              return (
                <a
                  key={item.href}
                  href={mainSiteHref(item.href)}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#EFF7FF] text-[#0D5EF4]"
                      : "text-[#0B1C39] hover:bg-slate-50"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-[#0D5EF4]" />
                  )}
                </a>
              );
            })}
            <Link
              href="/courses"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                pathname.startsWith("/courses")
                  ? "bg-[#EFF7FF] text-[#0D5EF4]"
                  : "text-[#0B1C39] hover:bg-slate-50"
              }`}
            >
              <span>Courses &amp; Packages</span>
            </Link>
            <Link
              href="/test-papers"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                pathname.startsWith("/test-papers")
                  ? "bg-[#EFF7FF] text-[#0D5EF4]"
                  : "text-[#0B1C39] hover:bg-slate-50"
              }`}
            >
              <span>Test Papers &amp; Mocks</span>
            </Link>
          </nav>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              {BRAND.helplines.map((line) => (
                <a
                  key={line.display}
                  href={line.tel}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#EFF7FF] text-[#0D5EF4] text-xs font-bold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{line.display}</span>
                </a>
              ))}
            </div>
            <a
              href={mainSiteHref("/admission-profiling")}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 w-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold py-3 rounded-full transition-colors"
            >
              <span>Apply for Admission Guidance</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
