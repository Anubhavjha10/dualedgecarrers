"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Eraser,
  Flag,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import type {
  PublicTestQuestion,
  TestPaper,
  TestQuestion,
  TestResult,
} from "@/lib/types/platform";
import { sanitizeQuestionsForExam } from "@/lib/services/backend-adapters";
import { usePlatform } from "@/lib/context/PlatformContext";
import MathText from "@/components/ui/MathText";

type QuestionPaletteStatus =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked"
  | "answered_marked";

function formatClock(totalSeconds: number) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function OnlineTestEngine({
  testPaper,
  rawQuestions = [],
  serverQuestions,
}: {
  testPaper: TestPaper;
  rawQuestions?: TestQuestion[];
  serverQuestions?: PublicTestQuestion[];
}) {
  const { submitTestAttempt, currentUser, isTestUnlocked } = usePlatform();
  const hasExamAccess =
    Boolean(currentUser) &&
    (currentUser?.role === "admin" || isTestUnlocked(testPaper));

  const publicQuestions = useMemo(
    () =>
      serverQuestions && serverQuestions.length > 0
        ? serverQuestions
        : sanitizeQuestionsForExam(rawQuestions),
    [serverQuestions, rawQuestions]
  );

  const subjects = useMemo(
    () =>
      Array.from(
        new Set(publicQuestions.map((q) => q.subject).filter(Boolean))
      ),
    [publicQuestions]
  );

  const totalSeconds = Math.max(60, testPaper.durationMinutes * 60);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>(() =>
    publicQuestions[0] ? { [publicQuestions[0].id]: true } : {}
  );
  const [markedForReview, setMarkedForReview] = useState<
    Record<string, boolean>
  >({});
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<TestResult | null>(
    null
  );
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<
    "all" | "correct" | "incorrect" | "unanswered"
  >("all");

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    syncFullscreen();
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const exitFullscreenIfActive = () => {
    if (typeof document !== "undefined" && document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleFinalSubmit = useCallback(async () => {
    if (submittedResult || submitting) return;
    setShowSubmitConfirm(false);
    setSubmitting(true);
    try {
      const elapsed = Math.max(1, totalSeconds - secondsLeft);
      const res = await submitTestAttempt({
        testPaperId: testPaper.id,
        answers,
        timeTakenSeconds: elapsed,
      });
      if (res) {
        setSubmittedResult(res);
        exitFullscreenIfActive();
      }
    } finally {
      setSubmitting(false);
    }
  }, [
    submittedResult,
    submitting,
    totalSeconds,
    secondsLeft,
    submitTestAttempt,
    testPaper.id,
    answers,
  ]);

  // Countdown timer
  useEffect(() => {
    if (submittedResult || publicQuestions.length === 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [submittedResult, publicQuestions.length]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (secondsLeft === 0 && !submittedResult && publicQuestions.length > 0) {
      void handleFinalSubmit();
    }
  }, [secondsLeft, submittedResult, publicQuestions.length, handleFinalSubmit]);

  const currentQuestion = publicQuestions[currentIdx];

  const goToQuestion = (idx: number) => {
    if (idx < 0 || idx >= publicQuestions.length) return;
    const target = publicQuestions[idx];
    setVisited((prev) => ({ ...prev, [target.id]: true }));
    setCurrentIdx(idx);
    setMobilePaletteOpen(false);
  };

  const jumpToSubject = (subject: string) => {
    const idx = publicQuestions.findIndex((q) => q.subject === subject);
    if (idx >= 0) goToQuestion(idx);
  };

  const selectOption = (optionIdx: number) => {
    if (!currentQuestion) return;
    setVisited((prev) => ({ ...prev, [currentQuestion.id]: true }));
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
  };

  const clearResponse = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleMarkForReview = () => {
    if (!currentQuestion) return;
    setMarkedForReview((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
    if (currentIdx < publicQuestions.length - 1) {
      goToQuestion(currentIdx + 1);
    }
  };

  const handleSaveAndNext = () => {
    if (currentIdx < publicQuestions.length - 1) {
      goToQuestion(currentIdx + 1);
    }
  };

  const getQuestionStatus = useCallback(
    (qid: string): QuestionPaletteStatus => {
      const isAnswered = answers[qid] !== undefined && answers[qid] !== null;
      const isMarked = Boolean(markedForReview[qid]);
      const isVisited = Boolean(visited[qid]);

      if (isAnswered && isMarked) return "answered_marked";
      if (isMarked) return "marked";
      if (isAnswered) return "answered";
      if (isVisited) return "not_answered";
      return "not_visited";
    },
    [answers, markedForReview, visited]
  );

  const summaryCounts = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let marked = 0;
    let notVisited = 0;

    for (const q of publicQuestions) {
      const st = getQuestionStatus(q.id);
      if (st === "answered") answered += 1;
      else if (st === "not_answered") notAnswered += 1;
      else if (st === "marked" || st === "answered_marked") marked += 1;
      else notVisited += 1;
    }

    return {
      answered,
      notAnswered,
      marked,
      notVisited,
      totalAnswered: publicQuestions.filter(
        (q) => answers[q.id] !== undefined && answers[q.id] !== null
      ).length,
    };
  }, [publicQuestions, getQuestionStatus, answers]);

  const handleRetry = () => {
    setAnswers({});
    setMarkedForReview({});
    setVisited(publicQuestions[0] ? { [publicQuestions[0].id]: true } : {});
    setCurrentIdx(0);
    setSecondsLeft(totalSeconds);
    setSubmittedResult(null);
    setReviewFilter("all");
  };

  // POST-SUBMISSION RESULT & SOLUTIONS FULL-SCREEN VIEW
  if (submittedResult) {
    const filteredEvaluations = submittedResult.evaluations.filter((ev) => {
      if (reviewFilter === "correct") return ev.isCorrect;
      if (reviewFilter === "incorrect") return !ev.isUnanswered && !ev.isCorrect;
      if (reviewFilter === "unanswered") return ev.isUnanswered;
      return true;
    });

    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
        {/* Top Result Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/test-papers"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1C39] hover:text-[#0D5EF4] bg-[#F3F6FA] px-3.5 py-2 rounded-full shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Test Papers</span>
            </Link>
            <h1 className="text-sm sm:text-base font-bold text-[#0B1C39] truncate">
              Result: {submittedResult.testTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold px-4 py-2 rounded-full"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2 rounded-full"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reattempt</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* Summary Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                  Test Submitted &amp; Evaluated
                </span>
                <h2 className="mt-2 text-2xl font-bold text-[#0B1C39]">
                  {submittedResult.testTitle}
                </h2>
              </div>
              <Link
                href="/student/results"
                className="text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
              >
                View All Attempts in Student Results →
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              <div className="rounded-2xl bg-[#EFF7FF] p-4 text-center">
                <Award className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-[#0B1C39]">
                  {submittedResult.score} / {submittedResult.maxMarks}
                </div>
                <div className="text-xs font-semibold text-[#5C6B7F]">
                  Score
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-emerald-800">
                  {submittedResult.correctCount}
                </div>
                <div className="text-xs font-semibold text-emerald-700">
                  Correct
                </div>
              </div>
              <div className="rounded-2xl bg-rose-50 p-4 text-center">
                <XCircle className="w-5 h-5 text-rose-600 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-rose-800">
                  {submittedResult.incorrectCount}
                </div>
                <div className="text-xs font-semibold text-rose-700">
                  Incorrect
                </div>
              </div>
              <div className="rounded-2xl bg-slate-100 p-4 text-center">
                <AlertTriangle className="w-5 h-5 text-slate-500 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-[#0B1C39]">
                  {submittedResult.unansweredCount}
                </div>
                <div className="text-xs font-semibold text-[#5C6B7F]">
                  Unanswered
                </div>
              </div>
              <div className="rounded-2xl bg-indigo-50 p-4 text-center">
                <div className="text-2xl font-extrabold text-indigo-800 mt-1">
                  {submittedResult.accuracyPercentage}%
                </div>
                <div className="text-xs font-semibold text-indigo-700 mt-1">
                  Accuracy
                </div>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4 text-center">
                <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-amber-900">
                  {formatClock(submittedResult.timeTakenSeconds)}
                </div>
                <div className="text-xs font-semibold text-amber-800">
                  Time Taken
                </div>
              </div>
            </div>
          </div>

          {/* Question-wise Solutions */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#0B1C39]">
                Answer Key &amp; Solutions ({filteredEvaluations.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "correct", label: "Correct" },
                    { id: "incorrect", label: "Incorrect" },
                    { id: "unanswered", label: "Unanswered" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReviewFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      reviewFilter === f.id
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-[#F3F6FA] text-[#5C6B7F] hover:text-[#0B1C39]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredEvaluations.map((ev, index) => (
                <div
                  key={ev.questionId}
                  className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-[#FAFCFF]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                      Question {index + 1} • {ev.subject}
                    </span>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        ev.isUnanswered
                          ? "bg-slate-200 text-slate-700"
                          : ev.isCorrect
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {ev.isUnanswered
                        ? "Unanswered (0)"
                        : ev.isCorrect
                          ? `Correct (+${ev.marksAwarded})`
                          : `Incorrect (${ev.marksAwarded})`}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-[#0B1C39]">
                    <MathText text={ev.questionText} />
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    {ev.options.map((opt, optIdx) => {
                      const isCorrectOpt = optIdx === ev.correctIndex;
                      const isSelectedWrong =
                        ev.selectedIndex === optIdx && !ev.isCorrect;

                      return (
                        <div
                          key={optIdx}
                          className={`px-3.5 py-2.5 rounded-xl border font-medium flex items-start gap-2 ${
                            isCorrectOpt
                              ? "bg-emerald-50 border-emerald-400 text-emerald-900"
                              : isSelectedWrong
                                ? "bg-rose-50 border-rose-400 text-rose-900"
                                : "bg-white border-slate-200 text-[#5C6B7F]"
                          }`}
                        >
                          <span className="font-bold shrink-0">
                            ({String.fromCharCode(65 + optIdx)})
                          </span>
                          <span className="min-w-0 flex-1">
                            <MathText text={opt} />
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {ev.explanation && (
                    <div className="rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] p-3.5 text-xs sm:text-sm text-[#0B1C39]">
                      <strong className="text-[#0D5EF4]">Solution: </strong>
                      <MathText text={ev.explanation} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!hasExamAccess) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md w-full shadow-sm space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <p className="text-base font-bold text-[#0B1C39]">
            Authentication and enrollment verification are required to access this test.
          </p>
          <Link
            href="/test-papers"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs font-bold px-5 py-2.5 rounded-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Test Papers</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md w-full shadow-sm space-y-4">
          <p className="text-base font-bold text-[#0B1C39]">
            No questions are attached to this test paper yet.
          </p>
          <Link
            href="/test-papers"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs font-bold px-5 py-2.5 rounded-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Test Papers</span>
          </Link>
        </div>
      </div>
    );
  }

  // FULL-SCREEN DISTRACTION-FREE CBT EXAM INTERFACE
  const paletteSidebarContent = (
    <>
      <div className="p-4 border-b border-slate-100 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0B1C39]">
            Question Palette
          </h3>
          <button
            type="button"
            onClick={() => setMobilePaletteOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
          <div className="rounded-xl bg-emerald-50 text-emerald-800 px-3 py-2 flex justify-between">
            <span>Answered</span>
            <span>{summaryCounts.answered}</span>
          </div>
          <div className="rounded-xl bg-rose-50 text-rose-700 px-3 py-2 flex justify-between">
            <span>Not Answered</span>
            <span>{summaryCounts.notAnswered}</span>
          </div>
          <div className="rounded-xl bg-purple-50 text-purple-800 px-3 py-2 flex justify-between">
            <span>Marked</span>
            <span>{summaryCounts.marked}</span>
          </div>
          <div className="rounded-xl bg-slate-100 text-slate-700 px-3 py-2 flex justify-between">
            <span>Not Visited</span>
            <span>{summaryCounts.notVisited}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto clean-scrollbar p-4">
        <div className="grid grid-cols-5 gap-2.5">
          {publicQuestions.map((q, idx) => {
            const status = getQuestionStatus(q.id);
            const isCurrent = idx === currentIdx;
            const statusStyles: Record<QuestionPaletteStatus, string> = {
              not_visited: "bg-slate-100 text-slate-600 border-slate-200",
              not_answered: "bg-rose-50 text-rose-700 border-rose-300",
              answered: "bg-emerald-500 text-white border-emerald-600",
              marked: "bg-purple-600 text-white border-purple-700",
              answered_marked:
                "bg-purple-600 text-white border-emerald-400 ring-2 ring-emerald-400",
            };

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goToQuestion(idx)}
                className={`relative h-10 rounded-xl border text-xs font-bold flex items-center justify-center transition-all ${
                  statusStyles[status]
                } ${isCurrent ? "ring-2 ring-[#0D5EF4] ring-offset-2" : ""}`}
              >
                {idx + 1}
                {status === "answered_marked" && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border border-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-slate-100 bg-[#FAFCFF] shrink-0 grid grid-cols-2 gap-2 text-[11px] text-[#5C6B7F]">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-500 shrink-0" />
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-rose-50 border border-rose-300 shrink-0" />
          <span>Not Answered</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-purple-600 shrink-0" />
          <span>Marked</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-300 shrink-0" />
          <span>Not Visited</span>
        </div>
      </div>
    </>
  );

  return (
    <div className="fixed inset-0 z-50 h-screen w-screen flex flex-col bg-[#F4F7FB] overflow-hidden">
      {/* Top Fullscreen Exam Bar */}
      <header className="h-16 shrink-0 bg-[#041F2F] text-white px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-9 h-9 rounded-lg bg-white overflow-hidden shrink-0 hidden sm:block">
            <Image
              src="/DEC-logo.png"
              alt="DualEdge Careers"
              fill
              sizes="36px"
              className="object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#60A5FA] truncate">
              {testPaper.examCategory}
            </div>
            <h1 className="text-sm sm:text-base font-bold truncate">
              {testPaper.title}
            </h1>
          </div>
        </div>

        {/* Subject Quick Jump Tabs (Desktop) */}
        {subjects.length > 1 && (
          <div className="hidden xl:flex items-center gap-1.5 bg-white/10 p-1 rounded-full">
            {subjects.map((sub) => {
              const active = currentQuestion.subject === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => jumpToSubject(sub)}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors ${
                    active
                      ? "bg-[#0D5EF4] text-white"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}

        {/* Timer + Fullscreen + Palette + Submit */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full font-mono text-xs sm:text-sm font-bold tabular-nums ${
              secondsLeft <= 120
                ? "bg-rose-500 text-white animate-pulse"
                : secondsLeft <= 300
                  ? "bg-amber-500 text-[#0B1C39]"
                  : "bg-white/15 text-white"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatClock(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            className="hidden sm:inline-flex items-center justify-center p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobilePaletteOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-2 rounded-full"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>
              {currentIdx + 1}/{publicQuestions.length}
            </span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => setShowSubmitConfirm(true)}
            className="bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs sm:text-sm font-bold px-4 sm:px-5 py-2 rounded-full shadow transition-colors"
          >
            {submitting ? "Submitting..." : "Submit Test"}
          </button>
        </div>
      </header>

      {/* Main 2-Pane Split Exam Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left/Center Question Pane */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Question Sub-header */}
          <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#0D5EF4] text-white text-xs font-bold px-3 py-1 rounded-full">
                Question {currentIdx + 1} of {publicQuestions.length}
              </span>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                {currentQuestion.subject} • {currentQuestion.topic}
              </span>
            </div>
            <span className="text-xs font-bold text-[#5C6B7F]">
              Marking: +{currentQuestion.marks} / -{currentQuestion.negativeMarks}
            </span>
          </div>

          {/* Independently Scrollable Question & Options Canvas */}
          <div className="flex-1 overflow-y-auto clean-scrollbar p-5 sm:p-8">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-4">
                <p className="text-base sm:text-lg font-semibold text-[#0B1C39] leading-relaxed">
                  <MathText text={currentQuestion.questionText} />
                </p>
                {currentQuestion.questionImage && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden max-w-md bg-slate-50 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentQuestion.questionImage}
                      alt="Question diagram"
                      className="max-h-60 w-auto mx-auto rounded"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((opt, idx) => {
                  const selected = answers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectOption(idx)}
                      className={`w-full text-left flex items-start sm:items-center gap-3.5 rounded-xl border px-4 py-3.5 text-sm sm:text-base font-medium transition-all ${
                        selected
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0B1C39] ring-2 ring-[#0D5EF4]/15"
                          : "bg-[#FAFCFF] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          selected
                            ? "bg-[#0D5EF4] text-white"
                            : "bg-white border border-slate-300 text-[#5C6B7F]"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <MathText text={opt} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pinned Bottom Action Bar */}
          <div className="shrink-0 bg-white border-t border-slate-200 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => goToQuestion(currentIdx - 1)}
                disabled={currentIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-45 text-xs font-bold text-[#0B1C39] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={clearResponse}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#5C6B7F] transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>

              <button
                type="button"
                onClick={handleMarkForReview}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold transition-colors ${
                  markedForReview[currentQuestion.id]
                    ? "bg-purple-600 text-white"
                    : "bg-purple-50 hover:bg-purple-100 text-purple-700"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {markedForReview[currentQuestion.id]
                    ? "Marked"
                    : "Mark for Review"}
                </span>
              </button>
            </div>

            {currentIdx < publicQuestions.length - 1 ? (
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
              >
                <span>Save &amp; Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
              >
                <Flag className="w-4 h-4" />
                <span>Review &amp; Submit</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Desktop Question Palette Sidebar (Independent Scroll Pane) */}
        <aside className="hidden lg:flex w-80 xl:w-96 shrink-0 bg-white border-l border-slate-200 flex-col h-full overflow-hidden">
          {paletteSidebarContent}
        </aside>
      </div>

      {/* Mobile Palette Slide-Over Drawer */}
      {mobilePaletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 lg:hidden flex justify-end"
          onClick={() => setMobilePaletteOpen(false)}
        >
          <aside
            className="w-80 max-w-full h-full bg-white flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {paletteSidebarContent}
          </aside>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowSubmitConfirm(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-[#0B1C39]">
                Submit Mock Test?
              </h3>
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <div className="rounded-xl bg-emerald-50 text-emerald-800 p-3">
                <div className="text-lg font-extrabold">
                  {summaryCounts.totalAnswered}
                </div>
                <div>Answered</div>
              </div>
              <div className="rounded-xl bg-rose-50 text-rose-700 p-3">
                <div className="text-lg font-extrabold">
                  {publicQuestions.length - summaryCounts.totalAnswered}
                </div>
                <div>Unanswered</div>
              </div>
              <div className="rounded-xl bg-purple-50 text-purple-800 p-3">
                <div className="text-lg font-extrabold">
                  {summaryCounts.marked}
                </div>
                <div>Marked for Review</div>
              </div>
              <div className="rounded-xl bg-[#EFF7FF] text-[#0D5EF4] p-3">
                <div className="text-lg font-extrabold">
                  {formatClock(secondsLeft)}
                </div>
                <div>Time Remaining</div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#5C6B7F]">
              Once submitted, your answers will be evaluated and detailed
              solutions will be unlocked immediately.
            </p>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1C39]"
              >
                Resume Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleFinalSubmit()}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? "Submitting..." : "Confirm Submit"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
