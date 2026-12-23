"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  getQuestionsApi,
  getTestPapersApi,
  mapBackendQuestionToFrontend,
  mapBackendTestPaperToFrontend,
  updateQuestionApi,
  updateTestPaperApi,
} from "@/lib/services/platform-api";
import {
  buildMarksNormalizationPlan,
  type MarksNormalizationPlan,
} from "@/lib/utils/marks-normalizer";
import { usePlatform } from "@/lib/context/PlatformContext";

interface MarksFixReport {
  questionsFixed: number;
  papersUpdated: number;
  failedItems: Array<{ label: string; error: string }>;
}

export default function FixTestMarksModal({
  open,
  onClose,
  onCompleted,
}: {
  open: boolean;
  onClose: () => void;
  onCompleted?: () => Promise<void> | void;
}) {
  const { refreshTestsStudioSectionAsync } = usePlatform();

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [plan, setPlan] = useState<MarksNormalizationPlan | null>(null);

  const [fixing, setFixing] = useState(false);
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [report, setReport] = useState<MarksFixReport | null>(null);

  const runScan = useCallback(async () => {
    setScanning(true);
    setScanError(null);
    setReport(null);
    try {
      const [rawPapers, rawQuestions] = await Promise.all([
        getTestPapersApi(true),
        getQuestionsApi(),
      ]);
      const allPapers = rawPapers.map(mapBackendTestPaperToFrontend);
      const libraryQuestions = rawQuestions.map(mapBackendQuestionToFrontend);

      const computed = buildMarksNormalizationPlan({
        allPapers,
        libraryQuestions,
      });
      setPlan(computed);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : "Unable to scan JEE Main and NEET test papers from server."
      );
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void runScan();
  }, [open, runScan]);

  useEffect(() => {
    if (!open || fixing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, fixing, onClose]);

  const handleConfirmFix = async () => {
    if (!plan || fixing || scanning) return;
    const totalSteps =
      plan.uniqueQuestionsToFix.length + plan.affectedPapers.length;
    if (totalSteps === 0) return;

    setFixing(true);
    setReport(null);

    let step = 0;
    let questionsFixed = 0;
    let papersUpdated = 0;
    const failedItems: Array<{ label: string; error: string }> = [];

    // 1. Update all affected questions to marks: 4, negativeMarks: 1
    for (const q of plan.uniqueQuestionsToFix) {
      step += 1;
      setProgress({
        current: step,
        total: totalSteps,
        label: `Normalizing question (${q.subject}): ${q.questionText.slice(0, 60)}...`,
      });
      try {
        await updateQuestionApi(q.id, {
          ...q,
          marks: 4,
          negativeMarks: 1,
        });
        questionsFixed += 1;
      } catch (err) {
        failedItems.push({
          label: `Question ${q.id} (${q.subject})`,
          error:
            err instanceof Error
              ? err.message
              : "Failed to update question marks.",
        });
      }
    }

    // 2. Recalculate & save each affected paper's totalMarks/totalQuestions
    for (const row of plan.affectedPapers) {
      step += 1;
      setProgress({
        current: step,
        total: totalSteps,
        label: `Updating paper totals: ${row.paper.title}`,
      });
      try {
        await updateTestPaperApi(row.paper.id, {
          ...row.paper,
          totalQuestions: row.totalQuestions,
          maxMarks: row.expectedTotalMarks,
        });
        papersUpdated += 1;
      } catch (err) {
        failedItems.push({
          label: row.paper.title,
          error:
            err instanceof Error
              ? err.message
              : "Failed to update test paper marks.",
        });
      }
    }

    setProgress(null);
    setReport({
      questionsFixed,
      papersUpdated,
      failedItems,
    });

    await Promise.allSettled([
      refreshTestsStudioSectionAsync("all"),
      Promise.resolve(onCompleted?.()),
    ]);
    setFixing(false);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fix-marks-modal-title"
      className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => {
        if (!fixing) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
      >
        <div className="shrink-0 px-6 py-4 border-b border-slate-100 bg-[#F9FBFF] flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>JEE Main &amp; NEET Marks Normalization</span>
            </div>
            <h3
              id="fix-marks-modal-title"
              className="mt-1 text-lg sm:text-xl font-bold text-[#0B1C39]"
            >
              Fix Test Marks (+4 / -1)
            </h3>
            <p className="mt-0.5 text-xs text-[#5C6B7F]">
              Scans all Engineering / JEE Main and Medical / NEET papers for
              questions whose marks ≠ +4 or negativeMarks ≠ -1 (e.g. 75 Qs
              showing 302 instead of 300 Marks) and normalizes them safely.
            </p>
          </div>
          <button
            type="button"
            disabled={fixing}
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full text-slate-400 hover:bg-slate-200/60 hover:text-[#0B1C39] disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain clean-scrollbar p-6 space-y-5">
          {fixing && progress && (
            <div className="rounded-2xl bg-[#EFF7FF] border border-blue-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#0B1C39]">
                <span className="inline-flex items-center gap-2 text-[#0D5EF4]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    Fixing {progress.current} / {progress.total}...
                  </span>
                </span>
                <span>
                  {Math.round((progress.current / progress.total) * 100)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-blue-100 overflow-hidden">
                <div
                  className="h-full bg-[#0D5EF4] transition-all duration-200"
                  style={{
                    width: `${Math.round((progress.current / progress.total) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-[#5C6B7F] truncate">
                {progress.label}
              </p>
            </div>
          )}

          {report && (
            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                report.failedItems.length > 0
                  ? "bg-amber-50/70 border-amber-200"
                  : "bg-emerald-50/70 border-emerald-200"
              }`}
            >
              <div className="flex items-center gap-2">
                {report.failedItems.length > 0 ? (
                  <AlertCircle className="w-5 h-5 text-amber-700" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                )}
                <h4 className="text-sm font-bold text-[#0B1C39]">
                  Marks Normalization Complete
                </h4>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                  <span className="block text-lg font-extrabold text-[#0D5EF4]">
                    {report.questionsFixed}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5C6B7F]">
                    Questions Fixed (+4 / -1)
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                  <span className="block text-lg font-extrabold text-emerald-700">
                    {report.papersUpdated}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5C6B7F]">
                    Papers Recalculated
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                  <span
                    className={`block text-lg font-extrabold ${
                      report.failedItems.length > 0
                        ? "text-rose-600"
                        : "text-[#0B1C39]"
                    }`}
                  >
                    {report.failedItems.length}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5C6B7F]">
                    Failed Items
                  </span>
                </div>
              </div>

              {report.failedItems.length > 0 && (
                <div className="bg-white rounded-xl border border-rose-200 p-3.5 text-xs space-y-1">
                  {report.failedItems.map((f) => (
                    <p key={f.label}>
                      <strong className="text-[#0B1C39]">{f.label}:</strong>{" "}
                      <span className="text-rose-700">{f.error}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {scanning ? (
            <div className="py-12 text-center space-y-2">
              <Loader2 className="w-7 h-7 animate-spin text-[#0D5EF4] mx-auto" />
              <p className="text-xs font-semibold text-[#5C6B7F]">
                Scanning JEE Main and NEET papers for marks mismatches...
              </p>
            </div>
          ) : scanError ? (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-center space-y-3">
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
              <p className="text-sm font-bold text-[#0B1C39]">Scan Failed</p>
              <p className="text-xs text-rose-700">{scanError}</p>
              <button
                type="button"
                onClick={() => void runScan()}
                className="inline-flex items-center gap-1.5 bg-[#0D5EF4] text-white text-xs font-bold px-4 py-2 rounded-xl"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            plan && (
              <>
                <div className="rounded-2xl border border-slate-200 bg-[#FAFCFF] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#0B1C39]">
                    Scanned {plan.totalPapersScanned} JEE Main &amp; NEET
                    paper(s) ·{" "}
                    <span className="text-[#0D5EF4]">
                      {plan.affectedPapers.length} paper(s) need normalization
                    </span>{" "}
                    ({plan.uniqueQuestionsToFix.length} unique question(s) not
                    at +4 / -1)
                  </span>

                  <button
                    type="button"
                    disabled={scanning || fixing}
                    onClick={() => void runScan()}
                    className="inline-flex items-center gap-1 text-[#0D5EF4] font-bold hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Rescan</span>
                  </button>
                </div>

                {plan.affectedPapers.length === 0 ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-8 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <p className="text-sm font-bold text-[#0B1C39]">
                      All JEE Main &amp; NEET Papers Already Follow +4 / -1 Marks
                    </p>
                    <p className="text-xs text-[#5C6B7F]">
                      Every scanned paper matches totalMarks = totalQuestions × 4
                      with +4 / -1 per question.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                          <tr>
                            <th className="py-3 px-4">Paper Title</th>
                            <th className="py-3 px-4">Subject Marks Breakdown</th>
                            <th className="py-3 px-3 text-center">
                              Bad Questions
                            </th>
                            <th className="py-3 px-4 text-right">
                              Total Marks Fix
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {plan.affectedPapers.map((row) => (
                            <tr
                              key={row.paper.id}
                              className="hover:bg-[#F8FBFF] align-top"
                            >
                              <td className="py-3 px-4">
                                <p className="font-bold text-[#0B1C39]">
                                  {row.paper.title}
                                </p>
                                <p className="text-[11px] text-[#5C6B7F]">
                                  {row.paper.mainCategory} ·{" "}
                                  {row.paper.examCategory} ·{" "}
                                  {row.totalQuestions} Qs
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-wrap gap-1.5">
                                  {row.subjectBreakdown.map((sb) => (
                                    <span
                                      key={sb.subject}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                        sb.hasMismatch
                                          ? "bg-amber-50 border-amber-200 text-amber-900"
                                          : "bg-[#F4F7FB] border-slate-200/80 text-[#0B1C39]"
                                      }`}
                                    >
                                      <span>{sb.subject}:</span>
                                      <span>{sb.questionCount} Qs</span>
                                      <span>·</span>
                                      {sb.currentMarks !== sb.expectedMarks ? (
                                        <span>
                                          {sb.currentMarks} →{" "}
                                          <strong>{sb.expectedMarks}</strong>
                                        </span>
                                      ) : (
                                        <span>{sb.expectedMarks} Marks</span>
                                      )}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center font-bold text-amber-700">
                                {row.mismatchedQuestionsCount}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap font-bold">
                                <span className="text-rose-600">
                                  {row.currentTotalMarks} Marks
                                </span>{" "}
                                →{" "}
                                <span className="text-emerald-700">
                                  {row.expectedTotalMarks} Marks
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )
          )}
        </div>

        <div className="shrink-0 px-6 py-4 border-t border-slate-100 bg-[#FAFCFF] flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-[#5C6B7F]">
            Forces marks = 4 and negativeMarks = 1 on affected questions and
            recalculates total paper marks cleanly.
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={fixing}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold text-[#0B1C39] hover:bg-slate-50 disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={
                fixing ||
                scanning ||
                !plan ||
                (plan.affectedPapers.length === 0 &&
                  plan.uniqueQuestionsToFix.length === 0)
              }
              onClick={() => void handleConfirmFix()}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-50 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors"
            >
              {fixing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{fixing ? "Fixing Marks..." : "Confirm & Fix"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
