"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldAlert } from "lucide-react";
import { usePlatform } from "@/lib/context/PlatformContext";
import { mainSiteHref } from "@/lib/config/portal-config";

export default function StudentPortalEntryPage() {
  const router = useRouter();
  const { currentUser, authHydrated } = usePlatform();

  useEffect(() => {
    if (!authHydrated) return;
    const search =
      typeof window !== "undefined" ? window.location.search : "";
    if (currentUser?.role === "student") {
      const params = new URLSearchParams(search);
      const redir = params.get("redirect") ?? "";
      if (redir.startsWith("/") && !redir.startsWith("//")) {
        router.replace(redir);
        return;
      }
      router.replace("/student/dashboard");
    } else if (!currentUser) {
      router.replace(`/login${search}`);
    }
  }, [authHydrated, currentUser, router]);

  if (authHydrated && currentUser?.role === "admin") {
    return (
      <div className="min-h-screen bg-[#F5F8FF] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#0B1C39]">
            Administrator Account Detected
          </h1>
          <p className="mt-2 text-sm text-[#5C6B7F] leading-relaxed">
            This subdomain (<span className="font-semibold">students.dualedgecareers.com</span>)
            is dedicated to the DualEdge Careers Student Portal. Admin management
            stays on the main website.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <a
              href={mainSiteHref("/admin/dashboard")}
              className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors"
            >
              <span>Open Admin Panel</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 text-[#0B1C39] text-sm font-bold px-6 py-3 rounded-full transition-colors"
            >
              <span>Sign In as Student</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F8FF] flex flex-col items-center justify-center p-6 text-center">
      <div className="relative w-16 h-16 rounded-2xl bg-white border border-slate-200 p-2 shadow-sm mb-4">
        <Image
          src="/DEC-logo.png"
          alt="DualEdge Careers Logo"
          fill
          sizes="64px"
          className="object-contain p-1.5"
          priority
        />
      </div>
      <h1 className="text-lg font-extrabold text-[#0B1C39]">
        DualEdge Careers Student Portal
      </h1>
      <p className="mt-1 text-sm text-[#5C6B7F]">
        Preparing your student workspace...
      </p>
      <div className="mt-5 w-7 h-7 rounded-full border-3 border-[#0D5EF4] border-t-transparent animate-spin" />
    </div>
  );
}
