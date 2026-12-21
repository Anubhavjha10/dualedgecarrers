"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  FileQuestion,
  Library,
  Loader2,
  Lock,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import MathText from "@/components/ui/MathText";
import QuestionEditorCard from "@/components/admin/QuestionEditorCard";
import CsvImportPanel from "@/components/admin/CsvImportPanel";
import AutoPaperGeneratorModal from "@/components/admin/AutoPaperGeneratorModal";
import { recordAutoGenHistory } from "@/lib/utils/auto-paper-generator";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";
import {
  clearLocalBuilderDraft,
  parseSubjectList,
  serializeSubjectList,
} from "@/lib/utils/test-builder";

export default function AdminSubjectQuestionsPage() {
  const params = useParams<{ id: string; subject: string }>();
  const router = useRouter();
  const {
    authHydrated,
    testPapers,
    questions,
    upsertTestPaperAsync,
    upsertQuestionAsync,
    bulkImportQuestionsWithSummaryAsync,
  } = usePlatform();

  const paperId = decodeURIComponent(params.id ?? "");
  const activeSubject = decodeURIComponent(params.subject ?? "");

  const paper = useMemo(
    () => testPapers.find((t) => t.id === paperId),
    [testPapers, paperId]
  );

  const [questionIds, setQuestionIds] = useState<string[]>(() =>
    paper ? [...paper.questionIds] : []
  );
  const [hydratedPaperId, setHydratedPaperId] = useState<string | null>(() =>
    paper ? paper.id : null
  );

  // Sync questionIds when paper arrives from backend
  useEffect(() => {
    if (paper && hydratedPaperId !== paper.id) {
      setQuestionIds([...paper.questionIds]);
      setHydratedPaperId(paper.id);
    }
  }, [paper, hydratedPaperId]);

  const [mode, setMode] = useState<"none" | "add" | "csv" | "library">("none");
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );
  const [libSearch, setLibSearch] = useState("");
  const [showAllSubjectsInLib, setShowAllSubjectsInLib] = useState(false);
  const [showAutoGeneratorModal, setShowAutoGeneratorModal] = useState(false);

  const [savingPaper, setSavingPaper] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const allPaperQuestions = useMemo(
    () =>
      questionIds
        .map((id) => questionMap.get(id))
        .filter((q): q is TestQuestion => Boolean(q)),
    [questionIds, questionMap]
  );

  const subjectsList = useMemo(() => {
    const parsed = paper ? parseSubjectList(paper.subject) : [];
    const hasCurrent = parsed.some(
      (s) => s.toLowerCase() === activeSubject.toLowerCase()
    );
    return hasCurrent || !activeSubject ? parsed : [...parsed, activeSubject];
  }, [paper, activeSubject]);

  const currentSubjectIdx = useMemo(
    () =>
      subjectsList.findIndex(
        (s) => s.toLowerCase() === activeSubject.toLowerCase()
      ),
    [subjectsList, activeSubject]
  );
  const nextSubject =
    currentSubjectIdx >= 0 && currentSubjectIdx < subjectsList.length - 1
      ? subjectsList[currentSubjectIdx + 1]
      : null;

  const subjectQuestions = useMemo(
    () =>
      allPaperQuestions.filter(
        (q) => q.subject.trim().toLowerCase() === activeSubject.trim().toLowerCase()
      ),
    [allPaperQuestions, activeSubject]
  );

  const subjectMarks = useMemo(
    () => subjectQuestions.reduce((sum, q) => sum + (q.marks || 0), 0),
    [subjectQuestions]
  );

  const filteredLibraryQuestions = useMemo(() => {
    const query = libSearch.trim().toLowerCase();
    return questions.filter((item) => {
      const matchSub =
        showAllSubjectsInLib ||
        item.subject.trim().toLowerCase() === activeSubject.trim().toLowerCase();
      const matchQuery =
        !query ||
        item.questionText.toLowerCase().includes(query) ||
        item.topic.toLowerCase().includes(query) ||
        item.subject.toLowerCase().includes(query);
      return matchSub && matchQuery;
    });
  }, [questions, showAllSubjectsInLib, activeSubject, libSearch]);

  const countForSubject = (sub: string) =>
    allPaperQuestions.filter(
      (q) => q.subject.trim().toLowerCase() === sub.trim().toLowerCase()
    ).length;

  const persistUpdatedQuestionIds = async (
    nextIds: string[],
    silent = false
  ): Promise<TestPaper | null> => {
    if (!paper) return null;
    const attached = nextIds
      .map((id) => questionMap.get(id))
      .filter((q): q is TestQuestion => Boolean(q));
    const totalMarks = attached.reduce((sum, q) => sum + (q.marks || 0), 0);

    setSavingPaper(true);
    if (!silent) setBanner(null);

    try {
      const saved = await upsertTestPaperAsync({
        ...paper,
        subject: serializeSubjectList(subjectsList) || paper.subject,
        questionIds: nextIds,
        totalQuestions: nextIds.length,
        maxMarks: totalMarks,
      });
      clearLocalBuilderDraft(paper.id);
      if (!silent) {
        setBanner({
          type: "success",
          text: `${activeSubject} questions saved to paper (${subjectQuestions.length} in ${activeSubject}, ${nextIds.length} total).`,
        });
      }
      return saved;
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to sync questions to this test paper.",
      });
      return null;
    } finally {
      setSavingPaper(false);
    }
  };

  if (!paper) {
    if (!authHydrated) {
      return (
        <AdminShell
          title={`${activeSubject || "Subject"} Questions`}
          subtitle="Loading subject question studio..."
        >
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-semibold text-[#5C6B7F] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#0D5EF4]" />
            <span>Loading subject workspace...</span>
          </div>
        </AdminShell>
      );
    }

    return (
      <AdminShell
        title={`${activeSubject || "Subject"} Questions`}
        subtitle="Dedicated subject-wise question workspace."
      >
        <div className="space-y-6">
          <Link
            href="/admin/tests"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Tests &amp; Series</span>
          </Link>

          <EmptyState
            icon={FileQuestion}
            title="Test paper not found"
            description="This test paper may not have loaded yet or may have been deleted."
            action={{ label: "Back to Tests & Series", href: "/admin/tests" }}
          />
        </div>
      </AdminShell>
    );
  }

  const hubHref = `/admin/tests/${encodeURIComponent(paper.id)}?step=3`;
  const reviewHref = `/admin/tests/${encodeURIComponent(paper.id)}?step=4`;

  const moveSubjectQuestion = (subjectIdx: number, direction: -1 | 1) => {
    const targetSubjectIdx = subjectIdx + direction;
    if (
      targetSubjectIdx < 0 ||
      targetSubjectIdx >= subjectQuestions.length
    ) {
      return;
    }
    const currentQ = subjectQuestions[subjectIdx];
    const swapQ = subjectQuestions[targetSubjectIdx];
    const posA = questionIds.indexOf(currentQ.id);
    const posB = questionIds.indexOf(swapQ.id);
    if (posA === -1 || posB === -1) return;

    const nextIds = [...questionIds];
    nextIds[posA] = swapQ.id;
    nextIds[posB] = currentQ.id;
    setQuestionIds(nextIds);
  };

  const removeQuestionFromPaper = async (qid: string) => {
    const nextIds = questionIds.filter((id) => id !== qid);
    setQuestionIds(nextIds);
    await persistUpdatedQuestionIds(nextIds, true);
  };

  const toggleLibraryQuestion = (qid: string) => {
    const exists = questionIds.includes(qid);
    const nextIds = exists
      ? questionIds.filter((id) => id !== qid)
      : [...questionIds, qid];
    setQuestionIds(nextIds);
  };

  const handleSaveAndContinue = async () => {
    const saved = await persistUpdatedQuestionIds(questionIds, true);
    if (!saved) return;
    if (nextSubject) {
      router.push(
        `/admin/tests/${encodeURIComponent(paper.id)}/subjects/${encodeURIComponent(nextSubject)}`
      );
    } else {
      router.push(reviewHref);
    }
  };

  return (
    <AdminShell
      title={`${activeSubject} — Question Studio`}
      subtitle={`${paper.title || "Test Paper"} • Dedicated subject authoring workspace`}
    >
      <div className="space-y-5 max-w-6xl">
        {/* Top Workspace Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={hubHref}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1C39] hover:text-[#0D5EF4] bg-[#F3F6FA] px-3.5 py-2 rounded-full transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Subjects Hub</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF7FF] border border-[#0D5EF4]/25 text-[#0D5EF4] text-xs font-bold">
                <Lock className="w-3 h-3" />
                <span>Subject: {activeSubject}</span>
              </span>

              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                {subjectQuestions.length} Qs • {subjectMarks} Marks
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingPaper}
                onClick={() => void persistUpdatedQuestionIds(questionIds)}
                className="inline-flex items-center gap-1.5 bg-[#F3F6FA] hover:bg-slate-200 disabled:opacity-60 text-[#0B1C39] text-xs font-bold px-4 py-2 rounded-full transition-colors"
              >
                {savingPaper ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save {activeSubject}</span>
              </button>

              <button
                type="button"
                disabled={savingPaper}
                onClick={() => void handleSaveAndContinue()}
                className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs font-bold px-5 py-2 rounded-full shadow-sm transition-colors"
              >
                <span>
                  {nextSubject
                    ? `Save & Next: ${nextSubject}`
                    : "Save & Review Paper"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Subject Quick-Switch Strip */}
          {subjectsList.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F] mr-1">
                Paper Subjects:
              </span>
              {subjectsList.map((sub) => {
                const isActive =
                  sub.toLowerCase() === activeSubject.toLowerCase();
                const cnt = countForSubject(sub);
                return (
                  <Link
                    key={sub}
                    href={`/admin/tests/${encodeURIComponent(paper.id)}/subjects/${encodeURIComponent(sub)}`}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      isActive
                        ? "bg-[#0B1C39] border-[#0B1C39] text-white"
                        : "bg-[#FAFCFF] border-slate-200 text-[#0B1C39] hover:border-[#0D5EF4] hover:text-[#0D5EF4]"
                    }`}
                  >
                    <BookOpen className="w-3 h-3 opacity-80" />
                    <span>{sub}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        isActive
                          ? "bg-white/20 text-white"
                          : cnt > 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {cnt}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {banner && (
          <div
            className={`rounded-2xl border px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              banner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="p-1 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Action Toolbar: Add / CSV / Library */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0B1C39]">
              {activeSubject} Questions ({subjectQuestions.length})
            </h2>
            <p className="text-xs text-[#5C6B7F]">
              Every question added or imported here is automatically tagged under{" "}
              <strong className="text-[#0B1C39]">{activeSubject}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingQuestionId(null);
                setMode(mode === "add" ? "none" : "add");
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-full transition-colors ${
                mode === "add"
                  ? "bg-[#0B1C39] text-white"
                  : "bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add {activeSubject} MCQ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingQuestionId(null);
                setMode(mode === "csv" ? "none" : "csv");
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-full transition-colors ${
                mode === "csv"
                  ? "bg-[#0B1C39] text-white"
                  : "bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4]"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingQuestionId(null);
                setMode(mode === "library" ? "none" : "library");
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-full transition-colors ${
                mode === "library"
                  ? "bg-[#0B1C39] text-white"
                  : "bg-[#F3F6FA] hover:bg-slate-200 text-[#0B1C39]"
              }`}
            >
              <Library className="w-3.5 h-3.5" />
              <span>Pick from Library</span>
            </button>
          </div>
        </div>

        {/* Inline Add MCQ Card (Subject Locked) */}
        {mode === "add" && (
          <QuestionEditorCard
            allowAddAnother
            lockedSubject={activeSubject}
            submitLabel={`Save to ${activeSubject}`}
            onCancel={() => setMode("none")}
            onSave={async (q, addAnother) => {
              const saved = await upsertQuestionAsync({
                ...q,
                subject: activeSubject,
              });
              const nextIds = questionIds.includes(saved.id)
                ? questionIds
                : [...questionIds, saved.id];
              setQuestionIds(nextIds);
              await upsertTestPaperAsync({
                ...paper,
                subject: serializeSubjectList(subjectsList) || paper.subject,
                questionIds: nextIds,
                totalQuestions: nextIds.length,
                maxMarks:
                  allPaperQuestions.reduce((s, item) => s + (item.marks || 0), 0) +
                  (questionIds.includes(saved.id) ? 0 : saved.marks || 0),
              });
              if (!addAnother) {
                setMode("none");
              }
            }}
          />
        )}

        {/* Inline Bulk CSV Upload (Subject Locked to activeSubject) */}
        {mode === "csv" && (
          <CsvImportPanel
            defaultSubject={activeSubject}
            forceSubject
            actionLabel={`Import into ${activeSubject}`}
            onClose={() => setMode("none")}
            onImport={async (parsed) => {
              const normalized = parsed.map((q) => ({
                ...q,
                subject: activeSubject,
              }));
              const summary =
                await bulkImportQuestionsWithSummaryAsync(normalized);
              const newIds = summary.inserted.map((item) => item.id);
              const reusedIds = summary.existingQuestionIds;
              const candidateIds = Array.from(
                new Set([...newIds, ...reusedIds])
              );
              const existingOnPaperSet = new Set(questionIds);
              const idsToAttach = candidateIds.filter(
                (id) => !existingOnPaperSet.has(id)
              );
              const nextIds = [...questionIds, ...idsToAttach];

              if (idsToAttach.length > 0) {
                setQuestionIds(nextIds);
                const marksLookup = new Map<string, TestQuestion>();
                for (const q of allPaperQuestions) marksLookup.set(q.id, q);
                for (const q of questions) marksLookup.set(q.id, q);
                for (const q of summary.matchedQuestions) marksLookup.set(q.id, q);
                for (const q of summary.inserted) marksLookup.set(q.id, q);

                const totalMarks = nextIds.reduce(
                  (sum, id) => sum + (marksLookup.get(id)?.marks || 0),
                  0
                );

                await upsertTestPaperAsync({
                  ...paper,
                  subject: serializeSubjectList(subjectsList) || paper.subject,
                  questionIds: nextIds,
                  totalQuestions: nextIds.length,
                  maxMarks: totalMarks,
                });
              }

              setBanner({
                type: "success",
                text: `CSV Import Complete for ${activeSubject} — Total Rows: ${summary.totalRows} • Added to Library: ${summary.addedCount} • Reused from Library: ${reusedIds.length} • Attached to Paper: ${idsToAttach.length}.`,
              });

              return {
                ...summary,
                reusedCount: reusedIds.length,
                attachedCount: idsToAttach.length,
              };
            }}
          />
        )}

        {/* Inline Library Picker */}
        {mode === "library" && (
          <div className="bg-white rounded-2xl border-2 border-[#0D5EF4]/25 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h4 className="text-sm sm:text-base font-bold text-[#0B1C39]">
                  Pick {showAllSubjectsInLib ? "Questions" : activeSubject} from Library
                </h4>
                <p className="text-xs text-[#5C6B7F]">
                  Select existing questions to attach/detach, then save changes.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAutoGeneratorModal(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white px-3.5 py-2 rounded-full shadow-xs transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Automatic Generate Paper</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("none")}
                  className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={libSearch}
                  onChange={(e) => setLibSearch(e.target.value)}
                  placeholder="Search questions by keyword or topic..."
                  className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-9 pr-4 py-2 text-xs sm:text-sm focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0B1C39] cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={showAllSubjectsInLib}
                  onChange={(e) => setShowAllSubjectsInLib(e.target.checked)}
                  className="accent-[#0D5EF4]"
                />
                <span>Include other subjects</span>
              </label>
            </div>

            <div className="max-h-72 overflow-y-auto clean-scrollbar space-y-2 pr-1">
              {filteredLibraryQuestions.length === 0 ? (
                <p className="text-xs text-[#5C6B7F] text-center py-6">
                  No matching {showAllSubjectsInLib ? "" : activeSubject} questions found in the library.
                </p>
              ) : (
                filteredLibraryQuestions.map((q) => {
                  const attached = questionIds.includes(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => toggleLibraryQuestion(q.id)}
                      className={`w-full text-left rounded-xl border p-3 flex items-start justify-between gap-3 transition-colors ${
                        attached
                          ? "bg-[#EFF7FF] border-[#0D5EF4]"
                          : "bg-[#FAFCFF] border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                          <span className="text-[#0D5EF4]">{q.subject}</span>
                          <span className="text-[#5C6B7F]">• {q.topic}</span>
                          <span className="text-[#5C6B7F]">
                            • +{q.marks}/-{q.negativeMarks}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-[#0B1C39] line-clamp-2">
                          <MathText text={q.questionText} />
                        </p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-1 ${
                          attached
                            ? "bg-[#0D5EF4] text-white"
                            : "bg-white border border-slate-300 text-transparent"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={async () => {
                  await persistUpdatedQuestionIds(questionIds);
                  setMode("none");
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Selection</span>
              </button>
            </div>
          </div>
        )}

        {showAutoGeneratorModal && (
          <AutoPaperGeneratorModal
            paper={paper}
            activeSubject={activeSubject}
            currentQuestionIds={questionIds}
            onClose={() => setShowAutoGeneratorModal(false)}
            onConfirm={async (result, { allowPartialDraft }) => {
              const existingSet = new Set(questionIds);
              const uniqueNewIds = result.selectedQuestionIds.filter(
                (id) => !existingSet.has(id)
              );
              const nextIds = [...questionIds, ...uniqueNewIds];

              const marksLookup = new Map<string, TestQuestion>();
              for (const q of allPaperQuestions) marksLookup.set(q.id, q);
              for (const q of questions) marksLookup.set(q.id, q);
              for (const q of result.selectedQuestions) marksLookup.set(q.id, q);

              const totalMarks = nextIds.reduce(
                (sum, id) => sum + (marksLookup.get(id)?.marks || 0),
                0
              );

              await upsertTestPaperAsync({
                ...paper,
                subject: serializeSubjectList(subjectsList) || paper.subject,
                questionIds: nextIds,
                totalQuestions: nextIds.length,
                maxMarks: totalMarks,
                isPublished:
                  result.isComplete && !allowPartialDraft
                    ? paper.isPublished
                    : false,
              });

              recordAutoGenHistory(
                paper.id,
                activeSubject,
                result.selectedQuestionIds
              );
              setQuestionIds(nextIds);
              setShowAutoGeneratorModal(false);
              setMode("none");
              setBanner({
                type: "success",
                text: result.isComplete
                  ? `Automatically added ${uniqueNewIds.length} ${activeSubject} questions (Preferred: ${paper.difficulty} — ${result.difficultyBreakdown.Easy} Easy, ${result.difficultyBreakdown.Moderate} Moderate, ${result.difficultyBreakdown.Hard} Hard).`
                  : `Attached partial draft selection (${uniqueNewIds.length}/${result.totalRequired} ${activeSubject} questions). Paper kept unpublished until remaining questions are added.`,
              });
            }}
          />
        )}

        {/* Subject Question Cards List */}
        {subjectQuestions.length === 0 ? (
          <EmptyState
            icon={FileQuestion}
            title={`No questions in ${activeSubject} yet`}
            description={`Use "Add ${activeSubject} MCQ", "Import CSV", or "Pick from Library" above to add questions for ${activeSubject}.`}
          />
        ) : (
          <div className="space-y-3.5">
            {subjectQuestions.map((q, idx) => {
              const isEditing = editingQuestionId === q.id;
              if (isEditing) {
                return (
                  <QuestionEditorCard
                    key={q.id}
                    initialQuestion={q}
                    lockedSubject={activeSubject}
                    submitLabel="Update Question"
                    onCancel={() => setEditingQuestionId(null)}
                    onSave={async (updated) => {
                      const saved = await upsertQuestionAsync({
                        ...updated,
                        subject: activeSubject,
                      });
                      if (saved.id !== q.id) {
                        const nextIds = questionIds.map((id) =>
                          id === q.id ? saved.id : id
                        );
                        setQuestionIds(nextIds);
                        await persistUpdatedQuestionIds(nextIds, true);
                      }
                      setEditingQuestionId(null);
                    }}
                  />
                );
              }

              return (
                <div
                  key={q.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="bg-[#0D5EF4] text-white px-2.5 py-0.5 rounded-full">
                        {activeSubject} Q{idx + 1}
                      </span>
                      <span className="bg-[#EFF7FF] text-[#0D5EF4] px-2.5 py-0.5 rounded-full">
                        {q.topic}
                      </span>
                      <span className="bg-slate-100 text-[#5C6B7F] px-2.5 py-0.5 rounded-full">
                        {q.difficulty} (+{q.marks} / -{q.negativeMarks})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSubjectQuestion(idx, -1)}
                        title="Move up"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B1C39] disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === subjectQuestions.length - 1}
                        onClick={() => moveSubjectQuestion(idx, 1)}
                        title="Move down"
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B1C39] disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingQuestionId(q.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-2.5 py-1 rounded-full"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeQuestionFromPaper(q.id)}
                        title="Remove from paper"
                        className="p-1.5 rounded-full text-rose-600 bg-rose-50 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-[#0B1C39] leading-relaxed">
                    <MathText text={q.questionText} />
                  </p>

                  {q.questionImage && (
                    <div className="rounded-xl border border-slate-200 overflow-hidden max-w-sm bg-slate-50 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={q.questionImage}
                        alt="Question diagram"
                        className="max-h-48 w-auto mx-auto rounded"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctOptionIndex;
                      return (
                        <div
                          key={optIdx}
                          className={`rounded-xl border px-3 py-2 text-xs flex items-start gap-2 ${
                            isCorrect
                              ? "bg-emerald-50 border-emerald-300 text-emerald-900 font-bold"
                              : "bg-[#FAFCFF] border-slate-200 text-[#5C6B7F]"
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                              isCorrect
                                ? "bg-emerald-600 text-white"
                                : "bg-white border border-slate-200"
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <MathText text={opt} />
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <p className="text-xs text-[#5C6B7F] bg-[#F3F6FA] rounded-xl px-3.5 py-2">
                      <strong className="text-[#0B1C39]">Explanation:</strong>{" "}
                      <MathText text={q.explanation} />
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>
    </AdminShell>
  );
}
