"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileText, Layers } from "lucide-react";
import type { TestPaper } from "@/lib/types/platform";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  buildStudentPortalTestLoginUrl,
  buildStudentPortalTestPurchaseUrl,
  buildStudentPortalUrl,
} from "@/lib/config/portal-links";

interface TestPaperCardProps {
  test: TestPaper;
  variant?: "free" | "paid";
}

export default function TestPaperCard({ test, variant }: TestPaperCardProps) {
  const { currentUser, isTestUnlocked, isItemPurchased } = usePlatform();
  const isPaid =
    variant === "paid"
      ? true
      : variant === "free"
        ? false
        : !test.isFree || Number(test.price ?? 0) > 0;

  const unlocked = !isPaid && isTestUnlocked(test);
  const purchased = isPaid && isItemPurchased("test_paper", test.id, test.title);
  const optionalOriginalPrice = (
    test as TestPaper & { originalPrice?: number }
  ).originalPrice;
  const hasDiscount =
    typeof optionalOriginalPrice === "number" &&
    optionalOriginalPrice > test.price;

  const subjects = test.subject
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const examLabel = test.examCategory?.trim()
    ? `${test.mainCategory} · ${test.examCategory.trim()}`
    : test.mainCategory;

  const difficultyTone =
    test.difficulty === "Hard"
      ? "text-rose-700 bg-rose-50 border-rose-200/70"
      : test.difficulty === "Easy"
        ? "text-emerald-700 bg-emerald-50 border-emerald-200/70"
        : "text-slate-700 bg-slate-100 border-slate-200/80";

  return (
    <article
      className={`group bg-white rounded-xl flex flex-col justify-between h-full transition-all duration-200 ${
        isPaid
          ? "border border-slate-200/95 border-t-[3px] border-t-[#0D5EF4] shadow-[0_3px_14px_rgba(11,28,57,0.04)] hover:shadow-[0_12px_30px_rgba(11,28,57,0.085)] hover:border-slate-300"
          : "border border-slate-200/90 shadow-[0_1px_4px_rgba(11,28,57,0.03)] hover:border-[#0D5EF4]/45 hover:shadow-[0_10px_24px_rgba(13,94,244,0.07)]"
      }`}
    >
      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        {/* Category & Status Header */}
        <div className="flex items-start justify-between gap-2.5 mb-3">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
              {examLabel}
            </span>
            {test.isFeatured && (
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-[#0B1C39] text-white">
                Featured
              </span>
            )}
          </div>

          {!isPaid ? (
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#EFF7FF] text-[#0D5EF4] border border-blue-200/80">
              Free Mock
            </span>
          ) : (
            <span
              className={`shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${difficultyTone}`}
            >
              {test.difficulty}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-base sm:text-[17px] font-bold text-[#0B1C39] leading-snug group-hover:text-[#0D5EF4] transition-colors line-clamp-2">
          {test.title}
        </h3>

        {/* Difficulty / Year / Subjects line */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C6B7F]">
          {!isPaid && (
            <>
              <span className="font-semibold text-[#0B1C39]">
                {test.difficulty} Level
              </span>
              {test.examYear && <span aria-hidden="true">·</span>}
            </>
          )}
          {test.examYear && <span>Paper {test.examYear}</span>}
          {subjects.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-full">
                {subjects.slice(0, 3).join(", ")}
                {subjects.length > 3 ? ` +${subjects.length - 3}` : ""}
              </span>
            </>
          )}
        </div>

        {/* Exam Specification Grid */}
        <div className="mt-auto pt-5">
          <div className="grid grid-cols-3 divide-x divide-slate-200/80 border-y border-slate-100 py-2.5 text-left">
            <div className="pr-2">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#0B1C39]">
                <FileText className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0" />
                <span>{test.totalQuestions}</span>
              </div>
              <span className="block text-[11px] font-medium text-[#5C6B7F] mt-0.5">
                Questions
              </span>
            </div>

            <div className="px-3">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#0B1C39]">
                <Layers className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0" />
                <span>{test.maxMarks}</span>
              </div>
              <span className="block text-[11px] font-medium text-[#5C6B7F] mt-0.5">
                Max Marks
              </span>
            </div>

            <div className="pl-3">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#0B1C39]">
                <Clock className="w-3.5 h-3.5 text-[#0D5EF4] shrink-0" />
                <span>{test.durationMinutes} min</span>
              </div>
              <span className="block text-[11px] font-medium text-[#5C6B7F] mt-0.5">
                Duration
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-5 sm:px-6 pb-5 pt-3.5 bg-[#FAFBFD] rounded-b-xl border-t border-slate-100">
        {!isPaid ? (
          !currentUser ? (
            <a
              href={buildStudentPortalTestLoginUrl(test)}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-lg transition-colors"
            >
              <span>Start Free Test</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          ) : (
            <Link
              href={
                unlocked
                  ? `/test-papers/${test.slug}`
                  : `/test-papers/${test.slug}?enroll=1`
              }
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-lg transition-colors"
            >
              {unlocked && <CheckCircle2 className="w-4 h-4 text-blue-100" />}
              <span>Start Free Test</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )
        ) : (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-lg sm:text-xl font-extrabold text-[#0B1C39]">
                  ₹{Number(test.price).toLocaleString("en-IN")}
                </span>
                {hasDiscount && (
                  <span className="text-xs font-medium text-slate-400 line-through">
                    ₹{Number(optionalOriginalPrice).toLocaleString("en-IN")}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-[#5C6B7F]">
                {purchased ? "Unlocked" : "Single Paper Access"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href={`/test-papers/${test.slug}`}
                className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#EFF7FF] border border-slate-200 hover:border-[#0D5EF4]/50 text-[#0B1C39] hover:text-[#0D5EF4] text-xs font-bold py-2.5 px-3 rounded-lg transition-colors"
              >
                <span>View Details</span>
              </Link>
              {purchased ? (
                <a
                  href={buildStudentPortalUrl("/student/my-tests")}
                  className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 px-3 rounded-lg transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Attempt Test</span>
                </a>
              ) : (
                <a
                  href={buildStudentPortalTestPurchaseUrl(test)}
                  className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-3 rounded-lg transition-colors"
                >
                  <span>Buy Test</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
