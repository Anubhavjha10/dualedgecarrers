"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  FileQuestion,
  Lock,
  PlayCircle,
  ShoppingCart,
} from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import OnlineTestEngine from "@/components/tests/OnlineTestEngine";
import { usePlatform } from "@/lib/context/PlatformContext";
import { getTestPaperDetailApi, mapBackendPublicQuestionToFrontend } from "@/lib/services/platform-api";
import type { PublicTestQuestion, TestQuestion } from "@/lib/types/platform";

export default function TestPaperDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { testPapers, questions, isTestUnlocked, addToCart } = usePlatform();
  const [started, setStarted] = useState(false);
  const [loadingPaper, setLoadingPaper] = useState(false);
  const [serverQuestions, setServerQuestions] = useState<PublicTestQuestion[]>([]);
  const [startError, setStartError] = useState("");

  const testPaper = testPapers.find((t) => t.slug === params.slug);

  if (!testPaper) {
    return (
      <>
        <PageBanner title="Test Paper Not Found" breadcrumbLabel="Test Papers" />
        <div className="py-20 text-center px-4">
          <h2 className="text-2xl font-bold text-[#0B1C39]">
            Requested test paper was not found.
          </h2>
          <Link
            href="/test-papers"
            className="mt-5 inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-sm font-bold px-6 py-3 rounded-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Test Papers</span>
          </Link>
        </div>
      </>
    );
  }

  const unlocked = isTestUnlocked(testPaper);
  const paperQuestions = testPaper.questionIds
    .map((qid) => questions.find((q) => q.id === qid))
    .filter((q): q is TestQuestion => Boolean(q));

  const handleStartTest = async () => {
    if (!testPaper) return;
    setStartError("");
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(testPaper.id)) {
      setLoadingPaper(true);
      try {
        const detail = await getTestPaperDetailApi(testPaper.slug);
        setServerQuestions(
          detail.questions.map(mapBackendPublicQuestionToFrontend)
        );
        setStarted(true);
      } catch (err) {
        setStartError(
          err instanceof Error
            ? err.message
            : "Unable to load test questions from server."
        );
      } finally {
        setLoadingPaper(false);
      }
      return;
    }
    setStarted(true);
  };

  const handleBuy = () => {
    addToCart({
      id: testPaper.id,
      itemType: "test_paper",
      title: testPaper.title,
      price: testPaper.price,
    });
    router.push("/checkout");
  };

  return (
    <>
      <PageBanner
        title={testPaper.title}
        breadcrumbLabel={testPaper.examCategory}
        subtitle={`${testPaper.subject} • ${testPaper.totalQuestions} Questions • ${testPaper.maxMarks} Marks • ${testPaper.durationMinutes} Minutes`}
      />

      <section className="py-12 md:py-16 bg-[#FAFCFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {started && unlocked ? (
            <OnlineTestEngine
              testPaper={testPaper}
              rawQuestions={paperQuestions}
              serverQuestions={serverQuestions}
            />
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-sm space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div>
                  <span
                    className={`inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                      testPaper.isFree
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {testPaper.isFree
                      ? "Free Sample Test"
                      : `Paid Test Paper • ₹${testPaper.price}`}
                  </span>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1C39]">
                    Exam Instructions &amp; Pattern
                  </h2>
                </div>

                <Link
                  href="/test-papers"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5C6B7F] hover:text-[#0D5EF4]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>All Test Papers</span>
                </Link>
              </div>

              {/* Meta cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
                  <FileQuestion className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
                  <div className="text-xl font-extrabold text-[#0B1C39]">
                    {testPaper.totalQuestions}
                  </div>
                  <div className="text-xs text-[#5C6B7F]">Total Questions</div>
                </div>
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
                  <Award className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
                  <div className="text-xl font-extrabold text-[#0B1C39]">
                    {testPaper.maxMarks}
                  </div>
                  <div className="text-xs text-[#5C6B7F]">Maximum Marks</div>
                </div>
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
                  <Clock className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
                  <div className="text-xl font-extrabold text-[#0B1C39]">
                    {testPaper.durationMinutes} min
                  </div>
                  <div className="text-xs text-[#5C6B7F]">Duration</div>
                </div>
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
                  <div className="text-xl font-extrabold text-[#0D5EF4] mt-1">
                    {testPaper.difficulty}
                  </div>
                  <div className="text-xs text-[#5C6B7F] mt-1">
                    Difficulty Level
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <div>
                <h3 className="text-base font-bold text-[#0B1C39] mb-3">
                  General Instructions
                </h3>
                <ul className="space-y-2.5">
                  {testPaper.instructions.map((inst) => (
                    <li
                      key={inst}
                      className="flex items-start gap-2.5 text-sm text-[#5C6B7F]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                      <span>{inst}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Start / Purchase Gate */}
              {unlocked ? (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs sm:text-sm text-[#5C6B7F]">
                    Answers and detailed explanations remain hidden until you
                    submit your test attempt.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStarted(true)}
                    className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-8 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                  >
                    <PlayCircle className="w-5 h-5" />
                    <span>Begin Online Test Now</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-amber-950">
                        Paid Test Paper — Purchase Required
                      </h4>
                      <p className="text-xs text-amber-900 mt-0.5">
                        Unlock this paper after verified payment via Razorpay
                        checkout.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleBuy}
                    className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full shrink-0 transition-colors"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Proceed to Checkout (₹{testPaper.price})</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
