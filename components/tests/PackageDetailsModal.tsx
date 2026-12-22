"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Lock, X } from "lucide-react";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";
import type { PublicTestPackageItem } from "@/lib/utils/public-packages";

interface PackageDetailsModalProps {
  pkg: PublicTestPackageItem | null;
  purchased: boolean;
  isAdminSession: boolean;
  onClose: () => void;
}

export default function PackageDetailsModal({
  pkg,
  purchased,
  isAdminSession,
  onClose,
}: PackageDetailsModalProps) {
  useEffect(() => {
    if (!pkg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pkg, onClose]);

  if (!pkg) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="package-modal-title"
      className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
      >
        <div className="px-6 py-5 border-b border-slate-100 bg-[#F9FBFF] flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
              {pkg.examCategoryText}
            </span>
            <h3
              id="package-modal-title"
              className="mt-1 text-lg sm:text-xl font-bold text-[#0B1C39]"
            >
              {pkg.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close package details"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-[#0B1C39]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto clean-scrollbar p-6 space-y-5">
          {pkg.description && (
            <p className="text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
              {pkg.description}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F7FAFE] border border-slate-200/80 p-3">
              <span className="block text-[11px] font-medium text-[#5C6B7F]">
                Included Tests
              </span>
              <span className="mt-0.5 block text-sm font-extrabold text-[#0B1C39]">
                {pkg.totalTests} Tests
              </span>
            </div>
            <div className="rounded-xl bg-[#F7FAFE] border border-slate-200/80 p-3">
              <span className="block text-[11px] font-medium text-[#5C6B7F]">
                Total Questions
              </span>
              <span className="mt-0.5 block text-sm font-extrabold text-[#0B1C39]">
                {pkg.totalQuestions > 0
                  ? `${pkg.totalQuestions} Questions`
                  : "As per papers"}
              </span>
            </div>
            {pkg.validity ? (
              <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#F7FAFE] border border-slate-200/80 p-3">
                <span className="block text-[11px] font-medium text-[#5C6B7F]">
                  Validity
                </span>
                <span className="mt-0.5 block text-sm font-extrabold text-[#0B1C39]">
                  {pkg.validity}
                </span>
              </div>
            ) : (
              pkg.subjects.length > 0 && (
                <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#F7FAFE] border border-slate-200/80 p-3">
                  <span className="block text-[11px] font-medium text-[#5C6B7F]">
                    Subjects
                  </span>
                  <span className="mt-0.5 block text-xs font-bold text-[#0B1C39] truncate">
                    {pkg.subjects.join(", ")}
                  </span>
                </div>
              )
            )}
          </div>

          {pkg.features.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                Included Highlights
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pkg.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-xs text-[#0B1C39] font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
              Tests Included in This Package
            </h4>
            {pkg.includedPapers.length === 0 ? (
              <p className="text-xs text-[#5C6B7F] bg-[#F7FAFE] border border-slate-200/80 rounded-xl p-4">
                {pkg.totalTests} test paper(s) configured in this package. Full
                syllabus tests are accessible on the Student Portal after
                enrollment.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {pkg.includedPapers.map((paper, idx) => (
                  <div
                    key={paper.id}
                    className="px-4 py-3 bg-white flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#0B1C39] truncate">
                        {idx + 1}. {paper.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#5C6B7F]">
                        <span>{paper.examCategory || paper.mainCategory}</span>
                        <span>·</span>
                        <span>{paper.totalQuestions} Qs</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {paper.durationMinutes} min
                        </span>
                        <span>·</span>
                        <span>{paper.difficulty}</span>
                      </div>
                    </div>

                    <Link
                      href={`/test-papers/${paper.slug}`}
                      className="text-xs font-bold text-[#0D5EF4] hover:underline shrink-0"
                    >
                      View Paper
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-[#FAFBFD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#0B1C39]">
              {pkg.discountedPrice === 0
                ? "Free"
                : `₹${pkg.discountedPrice.toLocaleString("en-IN")}`}
            </span>
            {pkg.originalPrice > pkg.discountedPrice && (
              <span className="text-sm text-slate-400 line-through">
                ₹{pkg.originalPrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          {purchased ? (
            <a
              href={buildStudentPortalUrl("/student/my-tests")}
              className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Purchased · Attempt Tests</span>
            </a>
          ) : isAdminSession ? (
            <span className="inline-flex items-center justify-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold px-4 py-2.5 rounded-xl">
              <Lock className="w-3.5 h-3.5" />
              <span>Student Account Required</span>
            </span>
          ) : (
            <a
              href={buildStudentPortalUrl("/test-papers")}
              className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl transition-colors"
            >
              <span>Proceed on Student Portal</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
