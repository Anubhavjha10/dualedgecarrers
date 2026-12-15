"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Eye, Printer, ShieldAlert, X } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { TestResult } from "@/lib/types/platform";
import MathText from "@/components/ui/MathText";

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export default function StudentResultsPage() {
  const { results } = usePlatform();
  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);

  return (
    <StudentShell
      title="My Results & Analytics"
      subtitle="Compare past mock test attempts, inspect accuracy trends, and review explanations."
    >
      <div className="space-y-6">
        {/* Performance Comparison Bars */}
        {results.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#0B1C39] mb-4">
              Attempt Performance Comparison
            </h2>
            <div className="space-y-3.5">
              {results.map((r) => {
                const pct =
                  r.maxMarks > 0
                    ? Math.max(0, Math.round((r.score / r.maxMarks) * 100))
                    : 0;
                return (
                  <div key={r.id}>
                    <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-1">
                      <span className="text-[#0B1C39] truncate pr-4">
                        {r.testTitle} ({r.submittedAt})
                      </span>
                      <span className="text-[#0D5EF4] font-bold shrink-0">
                        {r.score}/{r.maxMarks} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#EFF4FA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0D5EF4] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Past Attempts Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0B1C39]">
              Past Test Attempts ({results.length})
            </h2>
            <Link
              href="/student/test-papers"
              className="text-xs font-bold text-[#0D5EF4] hover:underline"
            >
              Attempt New Test →
            </Link>
          </div>

          {results.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5C6B7F]">
              No test attempts recorded yet. Start a free mock test to view your
              score analytics!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  <tr>
                    <th className="py-3.5 px-5">Test Title</th>
                    <th className="py-3.5 px-5">Score</th>
                    <th className="py-3.5 px-5">Correct / Wrong</th>
                    <th className="py-3.5 px-5">Accuracy</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5">Time Taken</th>
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5 text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFCFF]">
                      <td className="py-4 px-5 font-bold text-[#0B1C39]">
                        {r.testTitle}
                      </td>
                      <td className="py-4 px-5 font-extrabold text-[#0D5EF4]">
                        {r.score} / {r.maxMarks}
                      </td>
                      <td className="py-4 px-5 text-xs">
                        <span className="text-emerald-700 font-bold">
                          {r.correctCount} ✓
                        </span>{" "}
                        /{" "}
                        <span className="text-rose-600 font-bold">
                          {r.incorrectCount} ✗
                        </span>
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#0B1C39]">
                        {r.accuracyPercentage}%
                      </td>
                      <td className="py-4 px-5">
                        {r.status === "Cheating Detected" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 whitespace-nowrap">
                            <ShieldAlert className="w-3 h-3" />
                            <span>
                              Cheating Detected ({r.cheatingAttempts ?? 3}/3)
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 whitespace-nowrap">
                            Completed
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-[#5C6B7F]">
                        {formatDuration(r.timeTakenSeconds)}
                      </td>
                      <td className="py-4 px-5 text-[#5C6B7F]">
                        {r.submittedAt}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => setSelectedResult(r)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#5C6B7F] hover:text-[#0B1C39]"
                          title="Print / Download Result Report PDF"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {selectedResult && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Award className="w-5 h-5 text-[#0D5EF4]" />
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  {selectedResult.testTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResult(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B1C39]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-xl bg-[#EFF7FF] p-3">
                <div className="font-extrabold text-[#0D5EF4] text-lg">
                  {selectedResult.score}/{selectedResult.maxMarks}
                </div>
                <div className="text-xs text-[#5C6B7F]">Score</div>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <div className="font-extrabold text-emerald-700 text-lg">
                  {selectedResult.accuracyPercentage}%
                </div>
                <div className="text-xs text-emerald-700">Accuracy</div>
              </div>
              <div className="rounded-xl bg-slate-100 p-3">
                <div className="font-extrabold text-[#0B1C39] text-lg">
                  {formatDuration(selectedResult.timeTakenSeconds)}
                </div>
                <div className="text-xs text-[#5C6B7F]">Time</div>
              </div>
            </div>

            {selectedResult.status === "Cheating Detected" && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-2 text-xs text-rose-900">
                <div className="flex items-center gap-2 font-extrabold uppercase tracking-wider text-rose-700">
                  <ShieldAlert className="w-4 h-4" />
                  <span>
                    Status: Cheating Detected ({selectedResult.cheatingAttempts ?? 3}/3)
                  </span>
                </div>
                {selectedResult.finalViolationReason && (
                  <p>
                    <strong>Final Violation Reason:</strong>{" "}
                    {selectedResult.finalViolationReason}
                  </p>
                )}
              </div>
            )}

            {selectedResult.evaluations.length === 0 ? (
              <div className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-5 text-sm text-[#5C6B7F]">
                <CheckCircle2 className="w-5 h-5 text-[#0D5EF4] mb-2" />
                This is a preloaded demo summary attempt. Complete any live mock
                test under <strong>Test Papers</strong> to inspect full
                question-by-question answers and explanations here.
              </div>
            ) : (
              <div className="space-y-4">
                {selectedResult.evaluations.map((ev, i) => (
                  <div
                    key={ev.questionId}
                    className="rounded-xl border border-slate-200 p-4 space-y-2 text-sm bg-[#FAFCFF]"
                  >
                    <div className="flex justify-between font-bold text-xs">
                      <span className="text-[#0D5EF4]">Q{i + 1}</span>
                      <span
                        className={
                          ev.isCorrect ? "text-emerald-700" : "text-rose-600"
                        }
                      >
                        {ev.isUnanswered
                          ? "Unanswered"
                          : ev.isCorrect
                            ? "Correct"
                            : "Incorrect"}
                      </span>
                    </div>
                    <p className="font-semibold text-[#0B1C39]">
                      <MathText text={ev.questionText} />
                    </p>
                    {ev.selectedIndex !== null && !ev.isCorrect && (
                      <p className="text-xs text-rose-700">
                        <strong>Your Answer:</strong>{" "}
                        <MathText text={ev.options[ev.selectedIndex] ?? ""} />
                      </p>
                    )}
                    <p className="text-xs text-emerald-800">
                      <strong>Correct Answer:</strong>{" "}
                      <MathText text={ev.options[ev.correctIndex] ?? ""} />
                    </p>
                    {ev.explanation && (
                      <p className="text-xs text-[#5C6B7F]">
                        <strong>Explanation:</strong>{" "}
                        <MathText text={ev.explanation} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </StudentShell>
  );
}
