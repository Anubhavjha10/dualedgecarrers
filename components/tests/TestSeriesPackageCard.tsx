"use client";

import React from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { TestPaper, TestSeriesBundle } from "@/lib/types/platform";

export interface DerivedPackageMeta {
  examCategories: string[];
  subjects: string[];
  totalQuestions: number;
  validity?: string;
}

export function derivePackageMetadata(
  bundle: TestSeriesBundle,
  papersById: Map<string, TestPaper>
): DerivedPackageMeta {
  const linkedPapers = bundle.testPaperIds
    .map((id) => papersById.get(id))
    .filter((p): p is TestPaper => Boolean(p));

  const examCategories = Array.from(
    new Map(
      linkedPapers
        .map((p) => p.examCategory.trim())
        .filter(Boolean)
        .map((c) => [c.toLowerCase(), c])
    ).values()
  );

  const subjects = Array.from(
    new Map(
      linkedPapers
        .flatMap((p) => p.subject.split(","))
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => [s.toLowerCase(), s])
    ).values()
  );

  const totalQuestions = linkedPapers.reduce(
    (sum, p) => sum + (Number(p.totalQuestions) || 0),
    0
  );

  const rawValidity = (bundle as TestSeriesBundle & { validity?: string })
    .validity;

  return {
    examCategories,
    subjects,
    totalQuestions,
    validity: rawValidity?.trim() || undefined,
  };
}

interface TestSeriesPackageCardProps {
  bundle: TestSeriesBundle;
  meta: DerivedPackageMeta;
  badgeLabel?: "Recommended" | "Popular";
  purchased?: boolean;
  onExplore: (bundle: TestSeriesBundle) => void;
}

export default function TestSeriesPackageCard({
  bundle,
  meta,
  badgeLabel,
  purchased = false,
  onExplore,
}: TestSeriesPackageCardProps) {
  const hasDiscount =
    bundle.originalPrice > bundle.discountedPrice && bundle.originalPrice > 0;
  const savingsPct = hasDiscount
    ? Math.round(
        ((bundle.originalPrice - bundle.discountedPrice) /
          bundle.originalPrice) *
          100
      )
    : 0;

  const examSummary =
    meta.examCategories.length > 0
      ? meta.examCategories.join(" · ")
      : `${bundle.category} Exams`;

  return (
    <article className="bg-white rounded-2xl border border-[#DCE5F2] hover:border-[#0D5EF4]/55 shadow-[0_6px_24px_rgba(11,28,57,0.045)] hover:shadow-[0_14px_34px_rgba(13,94,244,0.09)] transition-all duration-200 flex flex-col justify-between h-full">
      {/* Structured Header */}
      <div className="px-6 pt-6 pb-5 border-b border-slate-100 bg-[#F9FBFF] rounded-t-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
            {examSummary}
          </span>

          <div className="flex items-center gap-1.5">
            {purchased && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                <span>Enrolled</span>
              </span>
            )}
            {badgeLabel && !purchased && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#0B1C39] text-white">
                {badgeLabel}
              </span>
            )}
          </div>
        </div>

        <h3 className="text-lg sm:text-xl font-bold text-[#0B1C39] leading-snug">
          {bundle.title}
        </h3>
        {bundle.description && (
          <p className="mt-2 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed line-clamp-2">
            {bundle.description}
          </p>
        )}
      </div>

      {/* Package Specifications */}
      <div className="px-6 py-5 flex-1">
        <dl className="divide-y divide-slate-100 text-xs sm:text-sm">
          <div className="py-2.5 first:pt-0 flex items-center justify-between gap-4">
            <dt className="font-medium text-[#5C6B7F]">Total Tests</dt>
            <dd className="font-bold text-[#0B1C39] text-right">
              {bundle.testPaperIds.length}{" "}
              {bundle.testPaperIds.length === 1 ? "Mock Test" : "Mock Tests"}
            </dd>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="font-medium text-[#5C6B7F]">Exam Category</dt>
            <dd className="font-semibold text-[#0B1C39] text-right">
              {examSummary}
            </dd>
          </div>

          {meta.subjects.length > 0 && (
            <div className="py-2.5 flex items-start justify-between gap-4">
              <dt className="font-medium text-[#5C6B7F] shrink-0">
                Subjects Included
              </dt>
              <dd className="font-semibold text-[#0B1C39] text-right">
                {meta.subjects.join(", ")}
              </dd>
            </div>
          )}

          {meta.validity && (
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="font-medium text-[#5C6B7F]">Validity</dt>
              <dd className="font-semibold text-[#0B1C39] text-right">
                {meta.validity}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Pricing & Primary CTA */}
      <div className="px-6 py-5 border-t border-slate-100 bg-[#FAFBFD] rounded-b-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#0B1C39] tracking-tight">
              {bundle.discountedPrice === 0
                ? "Free"
                : `₹${bundle.discountedPrice.toLocaleString("en-IN")}`}
            </span>
            {hasDiscount && (
              <span className="text-sm font-medium text-slate-400 line-through">
                ₹{bundle.originalPrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>
          {hasDiscount && savingsPct > 0 && (
            <p className="text-[11px] font-bold text-[#0D5EF4] mt-0.5">
              Save {savingsPct}% on full bundle
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onExplore(bundle)}
          className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition-colors w-full sm:w-auto shrink-0"
        >
          <span>Explore Package</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
