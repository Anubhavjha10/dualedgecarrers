"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  FileQuestion,
  Loader2,
  Lock,
  Maximize2,
  PlayCircle,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import OnlineTestEngine from "@/components/tests/OnlineTestEngine";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  getTestPaperDetailApi,
  mapBackendPublicQuestionToFrontend,
} from "@/lib/services/platform-api";
import type { PublicTestQuestion, TestQuestion } from "@/lib/types/platform";

export default function TestPaperDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { currentUser, testPapers, questions, isTestUnlocked, addToCart } =
    usePlatform();
  const [started, setStarted] = useState(false);
  const [loadingPaper, setLoadingPaper] = useState(false);
  const [serverQuestions, setServerQuestions] = useState<PublicTestQuestion[]>(
    []
  );
  const [startError, setStartError] = useState("");
  const [acknowledged, setAcknowledged] = useState(true);

  const testPaper = testPapers.find((t) => t.slug === params.slug);

  if (!testPaper) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
        <header className="h-16 bg-[#041F2F] text-white px-4 sm:px-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-lg bg-white overflow-hidden">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers"
                fill
                sizes="36px"
                className="object-contain"
              />
            </div>
            <span className="text-sm font-bold">DualEdge Exam Center</span>
          </Link>
          <Link
            href="/test-papers"
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Test Papers</span>
          </Link>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md w-full shadow-sm space-y-4">
            <FileQuestion className="w-12 h-12 text-[#0D5EF4] mx-auto" />
            <h2 className="text-xl font-bold text-[#0B1C39]">
              Test Paper Not Available
            </h2>
            <p className="text-sm text-[#5C6B7F]">
              This test paper could not be found or is no longer published.
            </p>
            <Link
              href="/test-papers"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Browse All Test Papers</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const unlocked =
    isTestUnlocked(testPaper) || currentUser?.role === "admin";
  const paperQuestions = testPaper.questionIds
    .map((qid) => questions.find((q) => q.id === qid))
    .filter((q): q is TestQuestion => Boolean(q));

  const requestFullscreenSafe = () => {
    if (
      typeof document !== "undefined" &&
      document.documentElement.requestFullscreen &&
      !document.fullscreenElement
    ) {
      void document.documentElement.requestFullscreen().catch(() => {
        // Gracefully ignore if browser blocks fullscreen
      });
    }
  };

  const handleStartTest = async () => {
    if (!testPaper || loadingPaper) return;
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
        requestFullscreenSafe();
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

    requestFullscreenSafe();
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

  if (started && unlocked) {
    return (
      <OnlineTestEngine
        testPaper={testPaper}
        rawQuestions={paperQuestions}
        serverQuestions={serverQuestions}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      {/* Minimal Distraction-Free Exam Lobby Top Bar */}
      <header className="h-16 bg-[#041F2F] text-white px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/test-papers"
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="relative w-9 h-9 rounded-lg bg-white overflow-hidden">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers"
                fill
                sizes="36px"
                className="object-contain"
              />
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="text-sm font-bold">DualEdge Exam Center</div>
              <div className="text-[11px] text-[#60A5FA] font-semibold">
                {testPaper.examCategory}
              </div>
            </div>
          </Link>
        </div>

        <Link
          href="/test-papers"
          className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full transition-colors shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Test Papers</span>
        </Link>
      </header>

      {/* Centered Exam Instructions Lobby */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="bg-white rounded-3xl border border-slate-200 max-w-4xl w-full p-6 sm:p-9 shadow-sm space-y-7">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                  {testPaper.mainCategory} • {testPaper.examCategory}
                </span>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${
                    testPaper.isFree
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {testPaper.isFree
                    ? "Free Diagnostic Test"
                    : `Paid • ₹${testPaper.price}`}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1C39] leading-tight">
                {testPaper.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#5C6B7F]">
                {testPaper.subject || "General"} • Exam Year {testPaper.examYear}
              </p>
            </div>
          </div>

          {/* 4 Exam Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <FileQuestion className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.totalQuestions}
              </div>
              <div className="text-xs text-[#5C6B7F]">Questions</div>
            </div>
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <Award className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.maxMarks}
              </div>
              <div className="text-xs text-[#5C6B7F]">Max Marks</div>
            </div>
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <Clock className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.durationMinutes} min
              </div>
              <div className="text-xs text-[#5C6B7F]">Duration</div>
            </div>
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <ShieldCheck className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.difficulty}
              </div>
              <div className="text-xs text-[#5C6B7F]">Difficulty</div>
            </div>
          </div>

          {/* General Instructions */}
          <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1C39]">
              Exam Instructions &amp; CBT Rules
            </h2>
            {testPaper.instructions.length === 0 ? (
              <ul className="space-y-2 text-xs sm:text-sm text-[#5C6B7F]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                  <span>
                    Use the Question Palette on the right to navigate between
                    questions or mark questions for review.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                  <span>
                    The test submits automatically when the countdown timer
                    reaches 00:00.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                  <span>
                    Your score card and detailed explanations unlock
                    immediately after submission.
                  </span>
                </li>
              </ul>
            ) : (
              <ul className="space-y-2 text-xs sm:text-sm text-[#5C6B7F]">
                {testPaper.instructions.map((inst, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {startError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{startError}</span>
            </div>
          )}

          {/* Start / Purchase Footer */}
          {unlocked ? (
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <label className="inline-flex items-start gap-2.5 text-xs sm:text-sm text-[#5C6B7F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0D5EF4]"
                />
                <span>
                  I have read the instructions and am ready to begin the timed
                  online test.
                </span>
              </label>

              <button
                type="button"
                disabled={!acknowledged || loadingPaper}
                onClick={() => void handleStartTest()}
                className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-55 text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all shrink-0"
              >
                {loadingPaper ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading Questions...</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4" />
                    <span>Start Fullscreen Exam</span>
                    <PlayCircle className="w-4 h-4" />
                  </>
                )}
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
                    Unlock full access to this mock test and detailed solutions
                    at checkout.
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
      </main>
    </div>
  );
}
