"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  Play,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import {
  getQuestionsApi,
  getTestPapersApi,
  mapBackendQuestionToFrontend,
  mapBackendTestPaperToFrontend,
  updateTestPaperApi,
} from "@/lib/services/platform-api";
import {
  buildJeeTopUpPlan,
  TARGET_QUESTIONS_PER_SUBJECT,
  type JeeTopUpDryRunPlan,
} from "@/lib/utils/jee-top-up";
import { usePlatform } from "@/lib/context/PlatformContext";

interface FailedPaperRecord {
  paperId: string;
  paperTitle: string;
  error: string;
}

interface TopUpExecutionReport {
  papersUpdated: number;
  papersAlreadyComplete: number;
  totalQuestionsAdded: number;
  addedBySubject: {
    Physics: number;
    Chemistry: number;
    Mathematics: number;
  };
  failedPapers: FailedPaperRecord[];
}

export default function AutoTopUpJeeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { refreshTestsStudioSectionAsync } = usePlatform();

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [plan, setPlan] = useState<JeeTopUpDryRunPlan | null>(null);

  const [applying, setApplying] = useState(false);
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
    currentTitle: string;
  } | null>(null);
  const [report, setReport] = useState<TopUpExecutionReport | null>(null);

  const runDryRunPreview = useCallback(async () => {
    setLoadingPreview(true);
    setPreviewError(null);
    setReport(null);
    try {
      const [rawPapers, rawQuestions] = await Promise.all([
        getTestPapersApi(true),
        getQuestionsApi(),
      ]);
      const allPapers = rawPapers.map(mapBackendTestPaperToFrontend);
      const libraryQuestions = rawQuestions.map(mapBackendQuestionToFrontend);

      const computed = buildJeeTopUpPlan({
        allPapers,
        libraryQuestions,
        targetPerSubject: TARGET_QUESTIONS_PER_SUBJECT,
      });
      setPlan(computed);
    } catch (err) {
      setPreviewError(
        err instanceof Error
          ? err.message
          : "Unable to fetch test papers and Question Library from server."
      );
    } finally {
      setLoadingPreview(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void runDryRunPreview();
  }, [open, runDryRunPreview]);

  useEffect(() => {
    if (!open || applying) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, applying, onClose]);

  const handleConfirmAndApply = async () => {
    if (!plan || applying || loadingPreview) return;
    const rowsToUpdate = plan.targetPapers.filter((r) => r.needsUpdate);
    if (rowsToUpdate.length === 0) return;

    setApplying(true);
    setReport(null);

    let papersUpdated = 0;
    let totalQuestionsAdded = 0;
    const addedBySubject = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
    };
    const failedPapers: FailedPaperRecord[] = [];

    for (let i = 0; i < rowsToUpdate.length; i++) {
      const row = rowsToUpdate[i];
      setProgress({
        current: i + 1,
        total: rowsToUpdate.length,
        currentTitle: row.paper.title,
      });

      try {
        await updateTestPaperApi(row.paper.id, {
          ...row.paper,
          subject: row.nextSubjectString,
          questionIds: row.nextQuestionIds,
          totalQuestions: row.nextTotalQuestions,
          maxMarks: row.nextMaxMarks,
        });
        papersUpdated += 1;
        totalQuestionsAdded += row.totalAdded;
        addedBySubject.Physics += row.plannedAddCounts.Physics;
        addedBySubject.Chemistry += row.plannedAddCounts.Chemistry;
        addedBySubject.Mathematics += row.plannedAddCounts.Mathematics;
      } catch (err) {
        failedPapers.push({
          paperId: row.paper.id,
          paperTitle: row.paper.title,
          error:
            err instanceof Error
              ? err.message
              : "Unexpected error updating test paper.",
        });
      }
    }

    setProgress(null);
    setReport({
      papersUpdated,
      papersAlreadyComplete: plan.papersAlreadyComplete,
      totalQuestionsAdded,
      addedBySubject,
      failedPapers,
    });

    try {
      await refreshTestsStudioSectionAsync("papers");
    } catch {
      // Non-fatal; individual errors are already reported
    }
    setApplying(false);
  };

  if (!open) return null;

  const totalShortage = plan
    ? plan.totalShortageBySubject.Physics +
      plan.totalShortageBySubject.Chemistry +
      plan.totalShortageBySubject.Mathematics
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auto-top-up-jee-title"
      className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => {
        if (!applying) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
      >
        {/* Modal Header */}
        <div className="shrink-0 px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 bg-[#F9FBFF]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Non-Destructive Bulk Upgrade</span>
            </div>
            <h3
              id="auto-top-up-jee-title"
              className="mt-1 text-lg sm:text-xl font-bold text-[#0B1C39]"
            >
              Auto Top-Up JEE Papers (25 Qs/Subject)
            </h3>
            <p className="mt-0.5 text-xs text-[#5C6B7F]">
              Targets Engineering / JEE Main papers and appends unique Physics,
              Chemistry, and Mathematics questions up to 25 per subject (75
              total) without deleting or altering existing questions.
            </p>
          </div>
          <button
            type="button"
            disabled={applying}
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full text-slate-400 hover:bg-slate-200/60 hover:text-[#0B1C39] disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain clean-scrollbar p-6 space-y-5">
          {/* Action Strip with Dry-Run Preview Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4F7FB] rounded-2xl border border-slate-200/80 px-4 py-3">
            <div className="text-xs text-[#5C6B7F] space-y-0.5">
              <p className="font-bold text-[#0B1C39]">
                Safe Append-Only Strategy
              </p>
              <p>
                Existing question IDs &amp; student attempts remain untouched.
                Run Dry-Run Preview first to inspect exact additions before
                saving.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingPreview || applying}
              onClick={() => void runDryRunPreview()}
              className="inline-flex items-center gap-2 bg-white hover:bg-[#EFF7FF] border border-slate-200 hover:border-[#0D5EF4]/40 text-[#0D5EF4] text-xs font-bold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-55 shrink-0"
            >
              {loadingPreview ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
              <span>{loadingPreview ? "Calculating..." : "Dry-Run Preview"}</span>
            </button>
          </div>

          {/* Live Progress Banner */}
          {applying && progress && (
            <div className="rounded-2xl bg-[#EFF7FF] border border-blue-200 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#0B1C39]">
                <span className="inline-flex items-center gap-2 text-[#0D5EF4]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    Updating {progress.current} / {progress.total} papers...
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
                Currently updating: <strong>{progress.currentTitle}</strong>
              </p>
            </div>
          )}

          {/* Final Execution Summary Report */}
          {report && (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                report.failedPapers.length > 0
                  ? "bg-amber-50/70 border-amber-200"
                  : "bg-emerald-50/70 border-emerald-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {report.failedPapers.length > 0 ? (
                    <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  )}
                  <div>
                    <h4 className="text-sm font-bold text-[#0B1C39]">
                      Top-Up Summary Report
                    </h4>
                    <p className="text-xs text-[#5C6B7F]">
                      Physics +{report.addedBySubject.Physics}, Chemistry +
                      {report.addedBySubject.Chemistry}, Mathematics +
                      {report.addedBySubject.Mathematics}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                  <span className="block text-lg font-extrabold text-emerald-700">
                    {report.papersUpdated}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5C6B7F]">
                    Papers Updated
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                  <span className="block text-lg font-extrabold text-[#0B1C39]">
                    {report.papersAlreadyComplete}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5C6B7F]">
                    Already at 25+
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                  <span className="block text-lg font-extrabold text-[#0D5EF4]">
                    {report.totalQuestionsAdded}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5C6B7F]">
                    Questions Added
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                  <span
                    className={`block text-lg font-extrabold ${
                      report.failedPapers.length > 0
                        ? "text-rose-600"
                        : "text-[#0B1C39]"
                    }`}
                  >
                    {report.failedPapers.length}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5C6B7F]">
                    Failed Papers
                  </span>
                </div>
              </div>

              {report.failedPapers.length > 0 && (
                <div className="bg-white rounded-xl border border-rose-200 p-4 space-y-2">
                  <p className="text-xs font-bold text-rose-700">
                    Failed Paper Updates
                  </p>
                  <ul className="divide-y divide-rose-100 text-xs">
                    {report.failedPapers.map((fp) => (
                      <li key={fp.paperId} className="py-2">
                        <span className="font-bold text-[#0B1C39]">
                          {fp.paperTitle}:
                        </span>{" "}
                        <span className="text-rose-700">{fp.error}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Error Loading Preview */}
          {previewError && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 text-center space-y-3">
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
              <p className="text-sm font-bold text-[#0B1C39]">
                Failed to Build Dry-Run Preview
              </p>
              <p className="text-xs text-rose-700">{previewError}</p>
              <button
                type="button"
                onClick={() => void runDryRunPreview()}
                className="inline-flex items-center gap-1.5 bg-[#0D5EF4] text-white text-xs font-bold px-4 py-2 rounded-xl"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Dry-Run Preview Metrics & Table */}
          {loadingPreview && !plan ? (
            <div className="py-12 text-center space-y-2">
              <Loader2 className="w-7 h-7 animate-spin text-[#0D5EF4] mx-auto" />
              <p className="text-xs font-semibold text-[#5C6B7F]">
                Inspecting Engineering / JEE Main papers and Question Library...
              </p>
            </div>
          ) : (
            plan &&
            !previewError && (
              <>
                {/* Summary Banner */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-bold text-[#0B1C39]">
                      {plan.papersFound} papers found,{" "}
                      <span className="text-[#0D5EF4]">
                        {plan.totalQuestionsToAttach} total questions to attach
                      </span>
                      : {plan.totalAttachBySubject.Physics} Physics,{" "}
                      {plan.totalAttachBySubject.Chemistry} Chemistry,{" "}
                      {plan.totalAttachBySubject.Mathematics} Mathematics
                    </p>
                    <span className="text-[11px] font-semibold text-[#5C6B7F]">
                      Library Pool: Phy {plan.libraryAvailableBySubject.Physics}{" "}
                      · Chem {plan.libraryAvailableBySubject.Chemistry} · Math{" "}
                      {plan.libraryAvailableBySubject.Mathematics}
                    </span>
                  </div>

                  {totalShortage > 0 && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Question Library shortage for some papers: Physics{" "}
                        {plan.totalShortageBySubject.Physics} short, Chemistry{" "}
                        {plan.totalShortageBySubject.Chemistry} short,
                        Mathematics {plan.totalShortageBySubject.Mathematics}{" "}
                        short. Available unique questions will still be attached.
                      </span>
                    </div>
                  )}
                </div>

                {plan.targetPapers.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs sm:text-sm text-[#5C6B7F]">
                    No active <strong>Engineering / JEE Main</strong> test
                    papers were found.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                          <tr>
                            <th className="py-3 px-4">Paper Title</th>
                            <th className="py-3 px-3 text-center">Physics</th>
                            <th className="py-3 px-3 text-center">Chemistry</th>
                            <th className="py-3 px-3 text-center">
                              Mathematics
                            </th>
                            <th className="py-3 px-3 text-center">Total</th>
                            <th className="py-3 px-4 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {plan.targetPapers.map((row) => (
                            <tr
                              key={row.paper.id}
                              className="hover:bg-[#F8FBFF]"
                            >
                              <td className="py-3 px-4">
                                <p className="font-bold text-[#0B1C39]">
                                  {row.paper.title}
                                </p>
                                <p className="text-[11px] text-[#5C6B7F]">
                                  {row.paper.difficulty} ·{" "}
                                  {row.paper.isPublished ? "Published" : "Draft"}
                                </p>
                              </td>
                              {(
                                ["Physics", "Chemistry", "Mathematics"] as const
                              ).map((sub) => {
                                const curr = row.currentCounts[sub];
                                const need = row.neededCounts[sub];
                                const add = row.plannedAddCounts[sub];
                                const short = row.shortageCounts[sub];
                                return (
                                  <td
                                    key={sub}
                                    className="py-3 px-3 text-center whitespace-nowrap"
                                  >
                                    <span className="font-bold text-[#0B1C39]">
                                      {curr}
                                    </span>
                                    {need > 0 && (
                                      <span
                                        className={`ml-1.5 inline-block px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                          short > 0
                                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                                            : "bg-[#EFF7FF] text-[#0D5EF4]"
                                        }`}
                                      >
                                        +{add}
                                        {short > 0 ? ` (${short} short)` : ""}
                                      </span>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="py-3 px-3 text-center font-bold text-[#0B1C39] whitespace-nowrap">
                                {row.paper.questionIds.length} →{" "}
                                {row.nextTotalQuestions}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                {row.totalNeeded === 0 ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                                    At 25+
                                  </span>
                                ) : row.totalShortage > 0 ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[11px]">
                                    +{row.totalAdded} / {row.totalNeeded}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4] font-bold text-[11px]">
                                    +{row.totalAdded} Qs
                                  </span>
                                )}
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

        {/* Footer Actions */}
        <div className="shrink-0 px-6 py-4 border-t border-slate-100 bg-[#FAFCFF] flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-[#5C6B7F]">
            {plan
              ? `${plan.papersNeedingUpdate} paper(s) will be updated · ${plan.papersAlreadyComplete} paper(s) already at 25+`
              : "Run Dry-Run Preview to inspect planned updates."}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={applying}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold text-[#0B1C39] hover:bg-slate-50 disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={
                applying ||
                loadingPreview ||
                !plan ||
                plan.papersNeedingUpdate === 0
              }
              onClick={() => void handleConfirmAndApply()}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-50 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors"
            >
              {applying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>
                {applying ? "Applying Top-Up..." : "Confirm & Apply Top-Up"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
