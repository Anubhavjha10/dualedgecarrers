"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  Printer,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { PublicTestQuestion, TestPaper, TestQuestion, TestResult } from "@/lib/types/platform";
import { sanitizeQuestionsForExam } from "@/lib/services/backend-adapters";
import { usePlatform } from "@/lib/context/PlatformContext";

type QuestionPaletteStatus =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked"
  | "answered_marked";

function formatClock(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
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
  const { submitTestAttempt } = usePlatform();

  // Prefer server-sanitized PublicTestQuestion[] (zero answer keys in browser); fallback to local sanitize
  const publicQuestions = useMemo(
    () =>
      serverQuestions && serverQuestions.length > 0
        ? serverQuestions
        : sanitizeQuestionsForExam(rawQuestions),
    [serverQuestions, rawQuestions]
  );

  const totalSeconds = testPaper.durationMinutes * 60;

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

  const handleFinalSubmit = useCallback(async () => {
    if (submittedResult || submitting) return;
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
      handleFinalSubmit();
    }
  }, [secondsLeft, submittedResult, publicQuestions.length, handleFinalSubmit]);

  const currentQuestion = publicQuestions[currentIdx];

  const goToQuestion = (idx: number) => {
    if (idx < 0 || idx >= publicQuestions.length) return;
    const target = publicQuestions[idx];
    setVisited((prev) => ({ ...prev, [target.id]: true }));
    setCurrentIdx(idx);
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

  const getQuestionStatus = (qid: string): QuestionPaletteStatus => {
    const isAnswered = answers[qid] !== undefined && answers[qid] !== null;
    const isMarked = Boolean(markedForReview[qid]);
    const isVisited = Boolean(visited[qid]);

    if (isAnswered && isMarked) return "answered_marked";
    if (isMarked) return "marked";
    if (isAnswered) return "answered";
    if (isVisited) return "not_answered";
    return "not_visited";
  };

  const handleRetry = () => {
    setAnswers({});
    setMarkedForReview({});
    setVisited(publicQuestions[0] ? { [publicQuestions[0].id]: true } : {});
    setCurrentIdx(0);
    setSecondsLeft(totalSeconds);
    setSubmittedResult(null);
  };

  // POST-SUBMISSION RESULT & SOLUTIONS SCREEN
  if (submittedResult) {
    return (
      <div className="space-y-8">
        {/* Summary Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                Test Submitted &amp; Evaluated
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1C39]">
                {submittedResult.testTitle}
              </h2>
              <p className="mt-1 text-sm text-[#5C6B7F]">
                Completed in {formatClock(submittedResult.timeTakenSeconds)} •
                Evaluated with +{publicQuestions[0]?.marks ?? 4} / -
                {publicQuestions[0]?.negativeMarks ?? 1} marking
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print / PDF Report</span>
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reattempt Test</span>
              </button>
            </div>
          </div>

          {/* Score Metrics */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="rounded-2xl bg-[#EFF7FF] p-4 text-center">
              <Award className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1" />
              <div className="text-2xl font-extrabold text-[#0B1C39]">
                {submittedResult.score} / {submittedResult.maxMarks}
              </div>
              <div className="text-xs font-semibold text-[#5C6B7F]">
                Total Score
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
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-xl font-bold text-[#0B1C39]">
              Question-wise Answer Review &amp; Solutions
            </h3>
            <Link
              href="/student/results"
              className="text-sm font-bold text-[#0D5EF4] hover:underline"
            >
              View All Attempts in Student Results →
            </Link>
          </div>

          <div className="space-y-5">
            {submittedResult.evaluations.map((ev, index) => (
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
                  {ev.questionText}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  {ev.options.map((opt, optIdx) => {
                    const isCorrectOpt = optIdx === ev.correctIndex;
                    const isSelectedWrong =
                      ev.selectedIndex === optIdx && !ev.isCorrect;

                    return (
                      <div
                        key={opt}
                        className={`px-3.5 py-2.5 rounded-xl border font-medium ${
                          isCorrectOpt
                            ? "bg-emerald-50 border-emerald-400 text-emerald-900"
                            : isSelectedWrong
                              ? "bg-rose-50 border-rose-400 text-rose-900"
                              : "bg-white border-slate-200 text-[#5C6B7F]"
                        }`}
                      >
                        <span className="font-bold mr-2">
                          ({String.fromCharCode(65 + optIdx)})
                        </span>
                        {opt}
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] p-3.5 text-xs sm:text-sm text-[#0B1C39]">
                  <strong className="text-[#0D5EF4]">Solution: </strong>
                  {ev.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-sm text-[#5C6B7F]">
          No questions are attached to this test paper yet.
        </p>
      </div>
    );
  }

  // LIVE CBT EXAM INTERFACE
  return (
    <div className="space-y-6">
      {/* Top Exam Header Bar */}
      <div className="bg-[#05283B] text-white rounded-2xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#60A5FA]">
            {testPaper.examCategory}
          </span>
          <h2 className="text-base sm:text-lg font-bold leading-snug">
            {testPaper.title}
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-mono text-sm font-bold ${
              secondsLeft <= 120
                ? "bg-rose-500 text-white"
                : "bg-white/15 text-white"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatClock(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={handleFinalSubmit}
            className="bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full shadow transition-colors"
          >
            Submit Test
          </button>
        </div>
      </div>

      {/* Main Split: Question Area + Question Navigation Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Display & Controls */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="bg-[#0D5EF4] text-white text-xs font-bold px-3 py-1 rounded-full">
                Question {currentIdx + 1} of {publicQuestions.length}
              </span>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                {currentQuestion.subject} • {currentQuestion.topic}
              </span>
            </div>
            <span className="text-xs font-semibold text-[#5C6B7F]">
              +{currentQuestion.marks} / -{currentQuestion.negativeMarks} Marks
            </span>
          </div>

          <div className="space-y-4">
            <p className="text-base sm:text-lg font-semibold text-[#0B1C39] leading-relaxed">
              {currentQuestion.questionText}
            </p>
            {currentQuestion.questionImage && (
              <div className="rounded-xl border border-slate-200 overflow-hidden max-w-md bg-slate-50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentQuestion.questionImage}
                  alt="Question diagram"
                  className="max-h-56 w-auto mx-auto rounded"
                />
              </div>
            )}
          </div>

          {/* 4 MCQ Options */}
          <div className="space-y-3">
            {currentQuestion.options.map((opt, idx) => {
              const selected = answers[currentQuestion.id] === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => selectOption(idx)}
                  className={`w-full text-left flex items-center gap-3.5 rounded-xl border px-4 py-3.5 text-sm sm:text-base font-medium transition-all ${
                    selected
                      ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0B1C39] ring-2 ring-[#0D5EF4]/15"
                      : "bg-[#FAFCFF] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      selected
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-white border border-slate-300 text-[#5C6B7F]"
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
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
                <span>Clear Response</span>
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
                    ? "Marked for Review"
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
                onClick={handleFinalSubmit}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
              >
                <Flag className="w-4 h-4" />
                <span>Save &amp; Submit Test</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Question Navigation Palette + 5 Status Indicators */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h3 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
            Question Navigation Palette
          </h3>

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

          {/* 5 Legend Indicators */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#5C6B7F]">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-slate-100 border border-slate-300 shrink-0" />
              <span>Not Visited</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-emerald-500 shrink-0" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-rose-50 border border-rose-300 shrink-0" />
              <span>Not Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-purple-600 shrink-0" />
              <span>Marked for Review</span>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <span className="relative w-4 h-4 rounded bg-purple-600 shrink-0">
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400" />
              </span>
              <span>Answered &amp; Marked for Review</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
