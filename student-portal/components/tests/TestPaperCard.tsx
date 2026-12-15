"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileQuestion,
  Lock,
  PlayCircle,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import type { TestPaper } from "@/lib/types/platform";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  buildLocalPaidTestLoginUrl,
  buildLocalTestLoginUrl,
} from "@/lib/config/test-links";

export default function TestPaperCard({ test }: { test: TestPaper }) {
  const router = useRouter();
  const { currentUser, addToCart, isTestUnlocked } = usePlatform();
  const isAdminSession = currentUser?.role === "admin";
  const unlocked = isTestUnlocked(test);
  const isPaid = !test.isFree || Number(test.price ?? 0) > 0;

  const subjectTags = test.subject
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const handlePurchase = () => {
    if (!currentUser) {
      router.push(buildLocalPaidTestLoginUrl(test));
      return;
    }
    addToCart({
      id: test.id,
      itemType: "test_paper",
      title: test.title,
      price: test.price,
    });
    router.push(
      `/checkout?returnTo=${encodeURIComponent(`/test-papers/${test.slug}`)}`
    );
  };

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/90 hover:border-[#0D5EF4]/45 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden h-full">
      {/* Subtle Top Category Accent Bar */}
      <div
        className={`h-1 w-full ${
          test.isFree
            ? "bg-gradient-to-r from-emerald-500 to-teal-400"
            : "bg-gradient-to-r from-[#0D5EF4] to-[#3B82F6]"
        }`}
      />

      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        {/* Category & Pricing Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
              {test.mainCategory}
              {test.examCategory ? ` • ${test.examCategory}` : ""}
            </span>
            {test.isFeatured && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <Sparkles className="w-2.5 h-2.5" />
                <span>Featured</span>
              </span>
            )}
          </div>

          <span
            className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
              test.isFree
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-slate-900 text-white"
            }`}
          >
            {test.isFree ? "FREE" : `₹${test.price}`}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-base sm:text-lg font-bold text-[#0B1C39] leading-snug group-hover:text-[#0D5EF4] transition-colors line-clamp-2">
          {test.title}
        </h3>

        {/* Meta line */}
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#5C6B7F]">
          <span>Year {test.examYear}</span>
          <span>•</span>
          <span
            className={
              test.difficulty === "Hard"
                ? "text-rose-600"
                : test.difficulty === "Easy"
                  ? "text-emerald-700"
                  : "text-amber-700"
            }
          >
            {test.difficulty} Level
          </span>
        </div>

        {/* Subject Chips */}
        {subjectTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {subjectTags.slice(0, 4).map((sub) => (
              <span
                key={sub}
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#F4F7FB] text-[#0B1C39] border border-slate-200/70"
              >
                {sub}
              </span>
            ))}
            {subjectTags.length > 4 && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-[#5C6B7F]">
                +{subjectTags.length - 4} more
              </span>
            )}
          </div>
        )}

        {/* Exam Metrics Row */}
        <div className="mt-auto pt-4">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8FAFD] border border-slate-200/70 p-2.5 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#0B1C39]">
                <FileQuestion className="w-3.5 h-3.5 text-[#0D5EF4]" />
                <span>{test.totalQuestions}</span>
              </div>
              <span className="text-[10px] font-medium text-[#5C6B7F]">
                Questions
              </span>
            </div>
            <div className="border-x border-slate-200/70">
              <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#0B1C39]">
                <Award className="w-3.5 h-3.5 text-[#0D5EF4]" />
                <span>{test.maxMarks}</span>
              </div>
              <span className="text-[10px] font-medium text-[#5C6B7F]">
                Max Marks
              </span>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#0B1C39]">
                <Clock className="w-3.5 h-3.5 text-[#0D5EF4]" />
                <span>{test.durationMinutes}m</span>
              </div>
              <span className="text-[10px] font-medium text-[#5C6B7F]">
                Duration
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer CTA */}
      <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-slate-100 flex items-center gap-2.5 bg-[#FCFDFF]">
        {!isPaid ? (
          !currentUser ? (
            <Link
              href={buildLocalTestLoginUrl(test)}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl shadow-xs transition-colors"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Start Free Test</span>
            </Link>
          ) : (
            <Link
              href={
                unlocked
                  ? `/test-papers/${test.slug}`
                  : `/test-papers/${test.slug}?enroll=1`
              }
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl shadow-xs transition-colors"
            >
              <PlayCircle className="w-4 h-4" />
              <span>{unlocked ? "Start Free Test" : "Enroll & Start Free Test"}</span>
              {unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />}
            </Link>
          )
        ) : unlocked ? (
          <Link
            href={`/test-papers/${test.slug}`}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl shadow-xs transition-colors"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Start Test</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
          </Link>
        ) : !currentUser ? (
          <>
            <Link
              href={buildLocalPaidTestLoginUrl(test)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold py-2.5 px-3 rounded-xl transition-colors"
            >
              <span>Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={buildLocalPaidTestLoginUrl(test)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-3 rounded-xl transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Buy Now ₹{test.price}</span>
            </Link>
            <span
              title="Paid mock test — login and purchase to unlock"
              className="p-2 rounded-xl bg-slate-100 text-slate-400 shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
            </span>
          </>
        ) : (
          <>
            <Link
              href={`/test-papers/${test.slug}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold py-2.5 px-3 rounded-xl transition-colors"
            >
              <span>Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            {isAdminSession ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl shrink-0">
                <Lock className="w-3 h-3" />
                <span>Student Purchase Only</span>
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handlePurchase}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-3 rounded-xl transition-colors"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Buy Now ₹{test.price}</span>
                </button>
                <span
                  title="Paid mock test — purchase to unlock"
                  className="p-2 rounded-xl bg-slate-100 text-slate-400 shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                </span>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
