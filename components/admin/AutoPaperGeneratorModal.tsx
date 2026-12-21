"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileWarning,
  Layers,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import MathText from "@/components/ui/MathText";
import { usePlatform } from "@/lib/context/PlatformContext";
import { resolveExamSubjectRule } from "@/lib/config/exam-paper-rules";
import {
  generateSubjectPaperSelection,
  toStrictLibraryQuestion,
  type AutoPaperGenerationResult,
  type StrictLibraryQuestion,
} from "@/lib/utils/auto-paper-generator";
import type { TestPaper } from "@/lib/types/platform";

interface AutoPaperGeneratorModalProps {
  paper: TestPaper;
  activeSubject: string;
  currentQuestionIds: string[];
  onClose: () => void;
  onConfirm: (
    result: AutoPaperGenerationResult,
    options: { allowPartialDraft: boolean }
  ) => Promise<void>;
}

export default function AutoPaperGeneratorModal({
  paper,
  activeSubject,
  currentQuestionIds,
  onClose,
  onConfirm,
}: AutoPaperGeneratorModalProps) {
  const { testPapers, refreshQuestionsAsync } = usePlatform();

  const rule = useMemo(
    () =>
      resolveExamSubjectRule(
        paper.mainCategory,
        paper.examCategory,
        activeSubject
      ),
    [paper.mainCategory, paper.examCategory, activeSubject]
  );

  const [loading, setLoading] = useState(Boolean(rule));
  const [loadError, setLoadError] = useState("");
  const [strictLibrary, setStrictLibrary] = useState<StrictLibraryQuestion[]>(
    []
  );
  const [preview, setPreview] = useState<AutoPaperGenerationResult | null>(null);
  const [previewTab, setPreviewTab] = useState<"topics" | "questions">("topics");
  const [confirmPartialDraft, setConfirmPartialDraft] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState("");

  // Tracks IDs shown in earlier previews of this modal session to boost variety on Regenerate
  const regenPenaltyIdsRef = useRef<Set<string>>(new Set());

  const runSelection = useCallback(
    (sourceQuestions: StrictLibraryQuestion[], boostVariety: boolean) => {
      if (!rule) return;
      if (boostVariety && preview) {
        for (const id of preview.selectedQuestionIds) {
          regenPenaltyIdsRef.current.add(id);
        }
      }
      const next = generateSubjectPaperSelection({
        libraryQuestions: sourceQuestions,
        rule,
        paperId: paper.id,
        subCategoryLabel: paper.examCategory,
        activeSubject,
        difficulty: paper.difficulty,
        existingPaperQuestionIds: new Set(currentQuestionIds),
        allTestPapers: testPapers,
        extraPenaltyIds: regenPenaltyIdsRef.current,
      });
      setPreview(next);
      setConfirmPartialDraft(false);
    },
    [rule, preview, paper.id, paper.examCategory, activeSubject, paper.difficulty, currentQuestionIds, testPapers]
  );

  const fetchAndGenerate = useCallback(async () => {
    if (!rule) return;
    setLoading(true);
    setLoadError("");
    try {
      const rawQuestions = await refreshQuestionsAsync();
      const mappedStrict = rawQuestions.map(toStrictLibraryQuestion);
      setStrictLibrary(mappedStrict);
      const initial = generateSubjectPaperSelection({
        libraryQuestions: mappedStrict,
        rule,
        paperId: paper.id,
        subCategoryLabel: paper.examCategory,
        activeSubject,
        difficulty: paper.difficulty,
        existingPaperQuestionIds: new Set(currentQuestionIds),
        allTestPapers: testPapers,
        extraPenaltyIds: regenPenaltyIdsRef.current,
      });
      setPreview(initial);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Unable to fetch Question Library from server."
      );
    } finally {
      setLoading(false);
    }
  }, [
    rule,
    refreshQuestionsAsync,
    paper.id,
    paper.examCategory,
    activeSubject,
    paper.difficulty,
    currentQuestionIds,
    testPapers,
  ]);

  const initializedRef = useRef(false);
  useEffect(() => {
    if (!rule || initializedRef.current) return;
    initializedRef.current = true;
    void fetchAndGenerate();
  }, [rule, fetchAndGenerate]);

  const handleConfirmClick = async () => {
    if (!preview || confirming) return;
    if (!preview.isComplete && !confirmPartialDraft) return;
    if (preview.selectedQuestionIds.length === 0) return;

    setConfirmError("");
    setConfirming(true);
    try {
      await onConfirm(preview, { allowPartialDraft: !preview.isComplete });
    } catch (err) {
      setConfirmError(
        err instanceof Error
          ? err.message
          : "Failed to save generated questions to this test paper."
      );
      setConfirming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#041F2F]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auto-gen-modal-title"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-slate-100 flex items-start justify-between gap-4 bg-[#FAFCFF] shrink-0">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Automatic Paper Generation Preview</span>
            </div>
            <h3
              id="auto-gen-modal-title"
              className="text-base sm:text-lg font-bold text-[#0B1C39]"
            >
              Automatic Generate Paper — {activeSubject}
            </h3>
          </div>
          <button
            type="button"
            disabled={confirming}
            onClick={onClose}
            aria-label="Close generator modal"
            className="p-2 rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-[#0B1C39] disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auto-loaded Exam Context Strip */}
        <div className="px-5 sm:px-7 py-3 bg-[#F3F6FA] border-b border-slate-200/80 flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[#0B1C39]">
            Exam: {paper.mainCategory}
          </span>
          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[#0D5EF4]">
            Sub-Category: {paper.examCategory || "Not Set"}
          </span>
          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[#0B1C39]">
            Subject: {activeSubject}
          </span>
          <span className="px-3 py-1 rounded-full bg-[#0B1C39] text-white">
            Preferred Difficulty: {paper.difficulty}
          </span>
          {rule && (
            <span className="px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4] border border-[#CFE3FF]">
              Rule Target: {rule.targetTotal} Questions
            </span>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto clean-scrollbar p-5 sm:p-7 space-y-5">
          {!rule ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-6 space-y-3 text-sm text-amber-950">
              <div className="flex items-start gap-3">
                <FileWarning className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <h4 className="font-bold">
                    No Automatic Weightage Rules Configured for This Configuration
                  </h4>
                  <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    Automatic paper generation currently supports{" "}
                    <strong>JEE Main</strong> (Engineering: Physics 60, Chemistry
                    60, Mathematics 60) and <strong>NEET</strong> (Medical:
                    Physics 50, Chemistry 50, Botany 50, Zoology 50).
                  </p>
                  <p className="text-xs text-amber-900">
                    Current paper settings: <strong>{paper.mainCategory}</strong>{" "}
                    • <strong>{paper.examCategory || "No Sub-Category"}</strong>{" "}
                    • Subject: <strong>{activeSubject}</strong>.
                  </p>
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#0D5EF4] animate-spin mx-auto" />
              <p className="text-sm font-bold text-[#0B1C39]">
                Loading live Question Library and matching {rule.examLabel}{" "}
                {activeSubject} rules...
              </p>
              <p className="text-xs text-[#5C6B7F]">
                Prioritizing {paper.difficulty} difficulty with balanced variety
                and duplicate checks.
              </p>
            </div>
          ) : loadError ? (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 space-y-3 text-rose-900">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold">
                    Unable to Load Question Library
                  </h4>
                  <p className="text-xs">{loadError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void fetchAndGenerate()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : preview ? (
            <>
              {/* Overview Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-3.5">
                  <span className="text-[11px] font-bold text-[#5C6B7F] block">
                    Total Required
                  </span>
                  <span className="text-xl font-extrabold text-[#0B1C39]">
                    {preview.totalRequired}
                  </span>
                </div>
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-3.5">
                  <span className="text-[11px] font-bold text-[#5C6B7F] block">
                    Eligible Library Pool
                  </span>
                  <span className="text-xl font-extrabold text-[#0D5EF4]">
                    {preview.totalAvailableEligible}
                  </span>
                </div>
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-3.5">
                  <span className="text-[11px] font-bold text-[#5C6B7F] block">
                    Selected
                  </span>
                  <span
                    className={`text-xl font-extrabold ${
                      preview.isComplete
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }`}
                  >
                    {preview.totalSelected}
                  </span>
                </div>
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-3.5">
                  <span className="text-[11px] font-bold text-[#5C6B7F] block">
                    Shortage
                  </span>
                  <span
                    className={`text-xl font-extrabold ${
                      preview.totalShortage === 0
                        ? "text-emerald-700"
                        : "text-rose-600"
                    }`}
                  >
                    {preview.totalShortage}
                  </span>
                </div>
              </div>

              {/* Excluded Invalid Difficulty Notice */}
              {preview.excludedInvalidDifficultyCount > 0 && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>
                      {preview.excludedInvalidDifficultyCount} question(s)
                    </strong>{" "}
                    in {activeSubject} have missing or invalid difficulty values
                    and were excluded (questions without valid difficulty are
                    never assigned a default).
                  </span>
                </div>
              )}

              {/* Empty Library State */}
              {preview.subjectLibraryTotalCount === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-center space-y-2">
                  <Layers className="w-8 h-8 text-slate-400 mx-auto" />
                  <h4 className="text-sm font-bold text-[#0B1C39]">
                    No {activeSubject} Questions in Question Library
                  </h4>
                  <p className="text-xs text-[#5C6B7F]">
                    Add or CSV-import {activeSubject} questions
                    into the Question Library before generating this paper.
                  </p>
                </div>
              ) : !preview.isComplete ? (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-2">
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm font-bold text-rose-900">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>
                      Insufficient Questions Across Available Difficulties — Paper Is
                      Incomplete ({preview.totalSelected} /{" "}
                      {preview.totalRequired})
                    </span>
                  </div>
                  <p className="text-xs text-rose-800">
                    The entire {activeSubject} Question Library has fewer unique
                    questions than required ({preview.totalRequired}) even after
                    checking all difficulties ({preview.difficultyPriority.join(" → ")})
                    and cross-topic replacements within {activeSubject}.
                  </p>
                  <ul className="max-h-28 overflow-y-auto clean-scrollbar text-xs text-rose-900 space-y-1 list-disc pl-5">
                    {preview.shortageMessages.map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-emerald-900">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Selected {preview.totalRequired} {activeSubject} questions
                      matching {rule.examLabel} rules (Preferred:{" "}
                      {paper.difficulty}
                      {preview.totalReplaced > 0
                        ? ` • ${preview.totalReplaced} via same-subject fallback`
                        : ""}
                      ).
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-800">
                    Mix: {preview.difficultyBreakdown.Easy} Easy •{" "}
                    {preview.difficultyBreakdown.Moderate} Moderate •{" "}
                    {preview.difficultyBreakdown.Hard} Hard
                  </span>
                </div>
              )}

              {/* Topic Substitutions Notice */}
              {preview.substitutions.length > 0 && (
                <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B1C39]">
                    <RefreshCw className="w-4 h-4 text-[#0D5EF4] shrink-0" />
                    <span>
                      Same-Subject Topic Substitutions ({preview.totalReplaced}{" "}
                      replacement question(s))
                    </span>
                  </div>
                  <ul className="max-h-32 overflow-y-auto clean-scrollbar space-y-1 text-xs text-[#0B1C39]">
                    {preview.substitutions.map((sub) => (
                      <li key={sub.originalTopic}>
                        <strong>{sub.originalTopic}</strong> (needed{" "}
                        {sub.missingCount} more, {sub.originalAvailable}{" "}
                        available) →{" "}
                        {sub.replacedCount > 0 ? (
                          <span>
                            filled {sub.replacedCount} from{" "}
                            {sub.donorTopics
                              .map((d) => `${d.donorTopic} (${d.count})`)
                              .join(", ")}
                          </span>
                        ) : (
                          <span className="text-rose-700 font-semibold">
                            no unused {activeSubject} questions available
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Preview Switch Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("topics")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      previewTab === "topics"
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                    }`}
                  >
                    Topic Breakdown ({preview.topicRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("questions")}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      previewTab === "questions"
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Review Selected ({preview.totalSelected})</span>
                  </button>
                </div>
                <span className="text-[11px] font-semibold text-[#5C6B7F]">
                  Already on paper (preserved): {currentQuestionIds.length}
                </span>
              </div>

              {previewTab === "topics" ? (
                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[#5C6B7F]">
                        <tr>
                          <th className="py-2.5 px-4 font-bold">Topic</th>
                          <th className="py-2.5 px-3 font-bold text-center">
                            Required
                          </th>
                          <th className="py-2.5 px-3 font-bold text-center">
                            Available
                          </th>
                          <th className="py-2.5 px-3 font-bold text-center">
                            Selected
                          </th>
                          <th className="py-2.5 px-4 font-bold text-right">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {preview.topicRows.map((row) => (
                          <tr
                            key={row.topic}
                            className={
                              row.status === "Insufficient"
                                ? "bg-rose-50/40"
                                : "bg-white"
                            }
                          >
                            <td className="py-2.5 px-4">
                              <div className="font-bold text-[#0B1C39]">
                                {row.topic}
                              </div>
                              {row.matchedLibraryTopics.length > 0 &&
                                row.matchedLibraryTopics.some(
                                  (t) =>
                                    t.toLowerCase() !== row.topic.toLowerCase()
                                ) && (
                                  <div className="text-[11px] text-[#5C6B7F]">
                                    Matched:{" "}
                                    {row.matchedLibraryTopics.join(", ")}
                                  </div>
                                )}
                              {row.replacedFromTopics.length > 0 && (
                                <div className="text-[11px] font-semibold text-[#0D5EF4] mt-0.5">
                                  Replacement from:{" "}
                                  {row.replacedFromTopics
                                    .map((d) => `${d.donorTopic} (${d.count})`)
                                    .join(", ")}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold text-[#0B1C39]">
                              {row.required}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold text-[#5C6B7F]">
                              {row.available}
                            </td>
                            <td className="py-2.5 px-3 text-center font-extrabold text-[#0D5EF4]">
                              {row.selected}
                              {row.replacementCount > 0 && (
                                <span className="block text-[10px] font-semibold text-[#5C6B7F]">
                                  ({row.directSelected} + {row.replacementCount}{" "}
                                  fallback)
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              {row.status === "Complete" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                                  Complete
                                </span>
                              ) : row.status === "Replaced" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4] border border-[#CFE3FF] text-[11px] font-bold">
                                  Replaced ({row.replacementCount})
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
                                  Insufficient (-{row.shortage})
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : preview.selectedQuestions.length === 0 ? (
                <p className="text-xs text-[#5C6B7F] text-center py-8">
                  No eligible {activeSubject} questions matched the{" "}
                  {rule.examLabel} {activeSubject} topics.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto clean-scrollbar pr-1">
                  {preview.selectedQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-200 bg-[#FAFCFF] p-3.5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-[#0D5EF4] text-white">
                            #{idx + 1}
                          </span>
                          <span className="text-[#0D5EF4]">{q.topic}</span>
                          <span className="text-[#5C6B7F]">
                            • {q.strictDifficulty}
                          </span>
                          {q.replacementForTopic && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                              Replacement for {q.replacementForTopic}
                            </span>
                          )}
                        </div>
                        <span className="text-[#5C6B7F]">
                          +{q.marks} / -{q.negativeMarks}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-[#0B1C39]">
                        <MathText text={q.questionText} />
                      </div>
                      {q.questionImage && (
                        <span className="inline-block text-[11px] font-semibold text-[#0D5EF4]">
                          Includes diagram image
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Explicit Incomplete Draft Confirmation Checkbox */}
              {!preview.isComplete && preview.totalSelected > 0 && (
                <label className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmPartialDraft}
                    onChange={(e) => setConfirmPartialDraft(e.target.checked)}
                    className="mt-0.5 accent-[#0D5EF4]"
                  />
                  <span>
                    <strong>Attach Partial Selection as Draft:</strong> I
                    understand this selection is incomplete (
                    {preview.totalSelected} of {preview.totalRequired} required)
                    and the test paper will remain unpublished until remaining
                    questions are added.
                  </span>
                </label>
              )}

              {confirmError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
                  {confirmError}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-7 py-4 border-t border-slate-100 bg-[#FAFCFF] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={!rule || loading || confirming || strictLibrary.length === 0}
            onClick={() => runSelection(strictLibrary, true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#EFF7FF] hover:bg-blue-100 disabled:opacity-45 text-[#0D5EF4] text-xs font-bold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Regenerate Selection</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={confirming}
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-45 text-xs font-bold text-[#0B1C39]"
            >
              Cancel
            </button>

            {preview && (
              <button
                type="button"
                disabled={
                  confirming ||
                  preview.selectedQuestionIds.length === 0 ||
                  (!preview.isComplete && !confirmPartialDraft)
                }
                onClick={() => void handleConfirmClick()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-45 text-white text-xs font-bold transition-colors"
              >
                {confirming ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Questions...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {preview.isComplete
                        ? `Confirm & Add Questions (${preview.totalSelected})`
                        : `Attach Partial Draft (${preview.totalSelected})`}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
