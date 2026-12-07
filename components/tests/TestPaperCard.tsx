"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  Clock,
  FileQuestion,
  Lock,
  PlayCircle,
  ShoppingCart,
} from "lucide-react";
import type { TestPaper } from "@/lib/types/platform";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function TestPaperCard({ test }: { test: TestPaper }) {
  const router = useRouter();
  const { addToCart, isTestUnlocked } = usePlatform();
  const unlocked = isTestUnlocked(test);

  const handlePurchase = () => {
    addToCart({
      id: test.id,
      itemType: "test_paper",
      title: test.title,
      price: test.price,
    });
    router.push("/checkout");
  };

  return (
    <div className="theme-card rounded-2xl p-6 flex flex-col justify-between bg-white">
      <div>
        {/* Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <span className="inline-flex items-center text-[11px] font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
            {test.examCategory}
          </span>
          <span
            className={`text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full ${
              test.isFree
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-amber-50 text-amber-800 border border-amber-200"
            }`}
          >
            {test.isFree ? "Free Mock" : `₹${test.price}`}
          </span>
        </div>

        <h3 className="text-lg font-bold text-[#0B1C39] leading-snug">
          {test.title}
        </h3>

        <p className="mt-1.5 text-xs font-semibold text-[#5C6B7F]">
          {test.subject} • Year {test.examYear} • Difficulty:{" "}
          <span className="text-[#0B1C39]">{test.difficulty}</span>
        </p>

        {/* Stats row */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#FAFCFF] border border-slate-100 p-3 text-center">
          <div>
            <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#0B1C39]">
              <FileQuestion className="w-3.5 h-3.5 text-[#0D5EF4]" />
              <span>{test.totalQuestions}</span>
            </div>
            <span className="text-[10px] text-[#5C6B7F]">Questions</span>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#0B1C39]">
              <Award className="w-3.5 h-3.5 text-[#0D5EF4]" />
              <span>{test.maxMarks}</span>
            </div>
            <span className="text-[10px] text-[#5C6B7F]">Max Marks</span>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#0B1C39]">
              <Clock className="w-3.5 h-3.5 text-[#0D5EF4]" />
              <span>{test.durationMinutes}m</span>
            </div>
            <span className="text-[10px] text-[#5C6B7F]">Duration</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2.5">
        {unlocked ? (
          <Link
            href={`/test-papers/${test.slug}`}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold py-2.5 px-4 rounded-full transition-colors"
          >
            <PlayCircle className="w-4 h-4" />
            <span>{test.isFree ? "Start Free Mock Test" : "Attempt Test"}</span>
          </Link>
        ) : (
          <>
            <Link
              href={`/test-papers/${test.slug}`}
              className="flex-1 inline-flex items-center justify-center gap-1 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold py-2.5 px-3 rounded-full transition-colors"
            >
              <span>Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handlePurchase}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-3 rounded-full transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Purchase</span>
            </button>
          </>
        )}
        {!unlocked && (
          <span
            title="Paid test — requires verified order"
            className="text-slate-400 shrink-0"
          >
            <Lock className="w-4 h-4" />
          </span>
        )}
      </div>
    </div>
  );
}
