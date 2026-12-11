"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileQuestion,
  Library,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import QuestionEditorCard from "@/components/admin/QuestionEditorCard";
import CsvImportPanel from "@/components/admin/CsvImportPanel";
import { usePlatform } from "@/lib/context/PlatformContext";
import type {
  TestDifficulty,
  TestPaper,
  TestQuestion,
} from "@/lib/types/platform";

const STANDARD_INSTRUCTIONS = [
  "Each question carries +4 marks for a correct answer and -1 mark for an incorrect answer.",
  "Unanswered questions carry 0 marks.",
  "Use the Question Palette to jump between questions or Mark for Review.",
  "Answers and detailed explanations are revealed immediately after submission.",
];

function createBlankTestPaper(defaultCategory = ""): TestPaper {
  return {
    id: `tst-${Date.now()}`,
    slug: "",
    title: "",
    mainCategory: "Engineering",
    examCategory: defaultCategory,
    examYear: String(new Date().getFullYear()),
    subject: "",
    totalQuestions: 0,
    maxMarks: 0,
    durationMinutes: 30,
    difficulty: "Moderate",
    price: 199,
    isFree: false,
    isPublished: true,
    isFeatured: false,
    isArchived: false,
    instructions: [...STANDARD_INSTRUCTIONS],
    questionIds: [],
  };
}

export default function AdminTestPaperBuilderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    testPapers,
    testCategories,
    addTestCategory,
    questions,
    upsertTestPaperAsync,
    upsertQuestionAsync,
    bulkImportQuestionsAsync,
  } = usePlatform();

  const rawId = decodeURIComponent(params.id ?? "new");
  const isNew = rawId === "new";
  const existingPaper = useMemo(
    () => (isNew ? undefined : testPapers.find((t) => t.id === rawId)),
    [isNew, testPapers, rawId]
  );

  const [draft, setDraft] = useState<TestPaper | null>(() =>
    isNew
      ? createBlankTestPaper(testCategories.Engineering[0] ?? "")
      : existingPaper
        ? {
            ...existingPaper,
            instructions: [...existingPaper.instructions],
            questionIds: [...existingPaper.questionIds],
          }
        : null
  );

  // Sync draft if existingPaper arrives after initial mount (e.g. backend hydration)
  useEffect(() => {
    if (!isNew && existingPaper && !draft) {
      setDraft({
        ...existingPaper,
        instructions: [...existingPaper.instructions],
        questionIds: [...existingPaper.questionIds],
      });
    }
  }, [isNew, existingPaper, draft]);

  const [newInstruction, setNewInstruction] = useState("");
  const [rightMode, setRightMode] = useState<
    "none" | "add" | "csv" | "library"
  >("none");
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );

  // Library picker filters
  const [libSearch, setLibSearch] = useState("");
  const [libSubject, setLibSubject] = useState("All");

  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const attachedQuestions = useMemo(() => {
    if (!draft) return [];
    const map = new Map(questions.map((q) => [q.id, q]));
    return draft.questionIds
      .map((qid) => map.get(qid))
      .filter((q): q is TestQuestion => Boolean(q));
  }, [draft, questions]);

  const totalMarks = useMemo(
    () => attachedQuestions.reduce((sum, q) => sum + (q.marks || 0), 0),
    [attachedQuestions]
  );

  const subjectBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of attachedQuestions) {
      const sub = q.subject || "General";
      counts[sub] = (counts[sub] || 0) + 1;
    }
    return Object.entries(counts);
  }, [attachedQuestions]);

  const librarySubjects = useMemo(
    () =>
      Array.from(
        new Set(questions.map((q) => q.subject.trim()).filter(Boolean))
      ).sort(),
    [questions]
  );

  const filteredLibraryQuestions = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return questions.filter((item) => {
      const matchSub = libSubject === "All" || item.subject === libSubject;
      const matchQuery =
        !q ||
        item.questionText.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchSub && matchQuery;
    });
  }, [questions, libSubject, libSearch]);

  if (!isNew && !draft) {
    return (
      <AdminShell
        title="Test Paper Builder"
        subtitle="Configure exam details and manage questions in one workspace."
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

  if (!draft) return null;

  const toggleLibraryQuestion = (qid: string) => {
    const exists = draft.questionIds.includes(qid);
    const nextIds = exists
      ? draft.questionIds.filter((id) => id !== qid)
      : [...draft.questionIds, qid];
    setDraft({ ...draft, questionIds: nextIds });
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= draft.questionIds.length) return;
    const nextIds = [...draft.questionIds];
    const [moved] = nextIds.splice(index, 1);
    nextIds.splice(targetIdx, 0, moved);
    setDraft({ ...draft, questionIds: nextIds });
  };

  const removeQuestionFromPaper = (qid: string) => {
    setDraft({
      ...draft,
      questionIds: draft.questionIds.filter((id) => id !== qid),
    });
  };

  const addInstructionLine = () => {
    const trimmed = newInstruction.trim();
    if (!trimmed) return;
    setDraft({
      ...draft,
      instructions: [...draft.instructions, trimmed],
    });
    setNewInstruction("");
  };

  const handleSavePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setStatusBanner({
        type: "error",
        text: "Please enter a Test Paper Title before saving.",
      });
      return;
    }

    setSaving(true);
    setStatusBanner(null);

    const resolvedSlug =
      draft.slug.trim() ||
      draft.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const resolvedSubject =
      draft.subject.trim() ||
      subjectBreakdown.map(([sub]) => sub).join(", ") ||
      "General";

    try {
      const saved = await upsertTestPaperAsync({
        ...draft,
        slug: resolvedSlug,
        subject: resolvedSubject,
        price: draft.isFree ? 0 : draft.price,
        totalQuestions: attachedQuestions.length,
        maxMarks: totalMarks,
      });
      setDraft({
        ...saved,
        instructions: [...saved.instructions],
        questionIds: [...saved.questionIds],
      });
      setStatusBanner({
        type: "success",
        text: "Test paper and attached questions saved.",
      });
      if (isNew && saved.id !== "new") {
        router.replace(`/admin/tests/${encodeURIComponent(saved.id)}`);
      }
    } catch (err) {
      setStatusBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to save test paper right now.",
      });
    } finally {
      setSaving(false);
    }
  };

  const catList = testCategories[draft.mainCategory] || [];
  const canQuickAddCat =
    draft.examCategory.trim() !== "" &&
    !catList.includes(draft.examCategory.trim());

  return (
    <AdminShell
      title={isNew ? "Create Test Paper" : draft.title || "Test Paper Builder"}
      subtitle="Configure paper settings on the left and author, import, or pick questions directly on the right."
    >
      <form onSubmit={handleSavePaper} className="space-y-6">
        {/* Top Action Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/tests"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1C39] hover:text-[#0D5EF4] bg-[#F3F6FA] px-3.5 py-2 rounded-full transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Tests &amp; Series</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                {attachedQuestions.length} Question(s)
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                {totalMarks} Total Marks
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-[#5C6B7F]">
                {draft.durationMinutes} min
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isNew && draft.slug && draft.isPublished && (
              <Link
                href={`/test-papers/${draft.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-4 py-2.5 rounded-full transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Preview Exam</span>
              </Link>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full shadow-sm transition-colors"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{saving ? "Saving..." : "Save Test Paper"}</span>
            </button>
          </div>
        </div>

        {statusBanner && (
          <div
            className={`rounded-2xl border px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              statusBanner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="p-1 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main 2-Column Builder */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL: Paper Metadata, Pricing, Instructions & Summary */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1C39] pb-2.5 border-b border-slate-100">
                Paper Configuration
              </h2>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Test Title *
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g., JEE Main 2026 Full Mock #1"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  URL Slug (auto if blank)
                </label>
                <input
                  type="text"
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  placeholder="e.g., jee-main-2026-mock-1"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Stream
                  </label>
                  <select
                    value={draft.mainCategory}
                    onChange={(e) => {
                      const mc = e.target.value as
                        | "Engineering"
                        | "Medical"
                        | "Other";
                      setDraft({
                        ...draft,
                        mainCategory: mc,
                        examCategory: testCategories[mc]?.[0] ?? "",
                      });
                    }}
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39]"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Medical">Medical</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Difficulty
                  </label>
                  <select
                    value={draft.difficulty}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        difficulty: e.target.value as TestDifficulty,
                      })
                    }
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39]"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Exam Category
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    list="builder-exam-cat-list"
                    value={draft.examCategory}
                    onChange={(e) =>
                      setDraft({ ...draft, examCategory: e.target.value })
                    }
                    placeholder="Select or type category..."
                    className="flex-1 rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                  {canQuickAddCat && (
                    <button
                      type="button"
                      onClick={() =>
                        addTestCategory(draft.mainCategory, draft.examCategory)
                      }
                      className="px-3 py-2 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] text-xs font-bold hover:bg-blue-100 shrink-0"
                    >
                      + Save
                    </button>
                  )}
                </div>
                <datalist id="builder-exam-cat-list">
                  {catList.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Subject(s)
                </label>
                <input
                  type="text"
                  value={draft.subject}
                  onChange={(e) =>
                    setDraft({ ...draft, subject: e.target.value })
                  }
                  placeholder="Auto-filled from questions if blank"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draft.durationMinutes}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        durationMinutes: Number(e.target.value) || 15,
                      })
                    }
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm text-[#0B1C39]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Exam Year
                  </label>
                  <input
                    type="text"
                    value={draft.examYear}
                    onChange={(e) =>
                      setDraft({ ...draft, examYear: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm text-[#0B1C39]"
                  />
                </div>
              </div>

              {/* Pricing & Visibility */}
              <div className="rounded-xl bg-[#FAFCFF] border border-slate-200/80 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B1C39] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isFree}
                      onChange={(e) =>
                        setDraft({ ...draft, isFree: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#0D5EF4]"
                    />
                    <span>Free Mock Test</span>
                  </label>

                  {!draft.isFree && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#5C6B7F]">₹</span>
                      <input
                        type="number"
                        min={1}
                        value={draft.price}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            price: Number(e.target.value) || 0,
                          })
                        }
                        className="w-24 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-sm font-bold text-[#0B1C39]"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-200/70 text-xs font-semibold">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isPublished}
                      onChange={(e) =>
                        setDraft({ ...draft, isPublished: e.target.checked })
                      }
                      className="accent-[#0D5EF4]"
                    />
                    <span>Published</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.isFeatured)}
                      onChange={(e) =>
                        setDraft({ ...draft, isFeatured: e.target.checked })
                      }
                      className="accent-[#0D5EF4]"
                    />
                    <span>Featured</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.isArchived)}
                      onChange={(e) =>
                        setDraft({ ...draft, isArchived: e.target.checked })
                      }
                      className="accent-[#0D5EF4]"
                    />
                    <span>Archived</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Subject Breakdown Summary */}
            {subjectBreakdown.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Subject Breakdown
                </h3>
                <div className="flex flex-wrap gap-2">
                  {subjectBreakdown.map(([sub, count]) => (
                    <span
                      key={sub}
                      className="text-xs font-bold bg-[#EFF7FF] text-[#0D5EF4] px-3 py-1 rounded-full"
                    >
                      {sub}: {count}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Instructions Editor */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Exam Instructions ({draft.instructions.length})
                </h3>
                {draft.instructions.length === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        instructions: [...STANDARD_INSTRUCTIONS],
                      })
                    }
                    className="text-[11px] font-bold text-[#0D5EF4] hover:underline"
                  >
                    + Fill Default Rules
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {draft.instructions.map((inst, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-2 rounded-xl bg-[#FAFCFF] border border-slate-100 px-3 py-2 text-xs text-[#0B1C39]"
                  >
                    <span>{inst}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          instructions: draft.instructions.filter(
                            (_, idx) => idx !== i
                          ),
                        })
                      }
                      className="text-slate-400 hover:text-rose-600 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newInstruction}
                  onChange={(e) => setNewInstruction(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addInstructionLine();
                    }
                  }}
                  placeholder="Add an exam instruction..."
                  className="flex-1 rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-xs text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addInstructionLine}
                  className="px-3.5 py-2 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] text-xs font-bold hover:bg-blue-100"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Questions Directly Inside This Paper */}
          <div className="lg:col-span-8 space-y-5">
            {/* Questions Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0B1C39]">
                  Questions in This Paper ({attachedQuestions.length})
                </h2>
                <p className="text-xs text-[#5C6B7F]">
                  Author MCQs, bulk upload CSV, or reuse from Question Library directly here.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestionId(null);
                    setRightMode(rightMode === "add" ? "none" : "add");
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-full transition-colors ${
                    rightMode === "add"
                      ? "bg-[#0B1C39] text-white"
                      : "bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Question</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestionId(null);
                    setRightMode(rightMode === "csv" ? "none" : "csv");
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-full transition-colors ${
                    rightMode === "csv"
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
                    setRightMode(rightMode === "library" ? "none" : "library");
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-full transition-colors ${
                    rightMode === "library"
                      ? "bg-[#0B1C39] text-white"
                      : "bg-[#F3F6FA] hover:bg-slate-200 text-[#0B1C39]"
                  }`}
                >
                  <Library className="w-3.5 h-3.5" />
                  <span>Pick from Library ({questions.length})</span>
                </button>
              </div>
            </div>

            {/* Inline Add Question Card */}
            {rightMode === "add" && (
              <QuestionEditorCard
                allowAddAnother
                defaultSubject={
                  draft.mainCategory === "Medical" ? "Biology" : "Physics"
                }
                submitLabel="Save & Attach to Paper"
                onCancel={() => setRightMode("none")}
                onSave={async (q, addAnother) => {
                  const saved = await upsertQuestionAsync(q);
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          questionIds: prev.questionIds.includes(saved.id)
                            ? prev.questionIds
                            : [...prev.questionIds, saved.id],
                        }
                      : prev
                  );
                  if (!addAnother) {
                    setRightMode("none");
                  }
                }}
              />
            )}

            {/* Inline Bulk CSV Import */}
            {rightMode === "csv" && (
              <CsvImportPanel
                actionLabel="Import & Attach to Paper"
                onClose={() => setRightMode("none")}
                onImport={async (parsed) => {
                  const savedList = await bulkImportQuestionsAsync(parsed);
                  const newIds = savedList.map((item) => item.id);
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          questionIds: Array.from(
                            new Set([...prev.questionIds, ...newIds])
                          ),
                        }
                      : prev
                  );
                  setRightMode("none");
                }}
              />
            )}

            {/* Inline Reusable Library Picker */}
            {rightMode === "library" && (
              <div className="bg-white rounded-2xl border-2 border-[#0D5EF4]/25 p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-[#0B1C39]">
                      Pick Questions from Library
                    </h4>
                    <p className="text-xs text-[#5C6B7F]">
                      Click any question below to attach or detach it from this paper.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRightMode("none")}
                    className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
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
                  <select
                    value={libSubject}
                    onChange={(e) => setLibSubject(e.target.value)}
                    className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0B1C39]"
                  >
                    <option value="All">All Subjects</option>
                    {librarySubjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="max-h-72 overflow-y-auto clean-scrollbar space-y-2 pr-1">
                  {filteredLibraryQuestions.length === 0 ? (
                    <p className="text-xs text-[#5C6B7F] text-center py-6">
                      No matching questions in the library. Use{" "}
                      <strong>+ Add Question</strong> or{" "}
                      <strong>Import CSV</strong> above!
                    </p>
                  ) : (
                    filteredLibraryQuestions.map((q) => {
                      const attached = draft.questionIds.includes(q.id);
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
                              {q.questionText}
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
              </div>
            )}

            {/* Attached Questions List */}
            {attachedQuestions.length === 0 ? (
              <EmptyState
                icon={FileQuestion}
                title="No questions in this test paper yet"
                description="Add your first MCQ question directly above, upload a CSV file, or pick existing questions from your Question Library."
                action={{
                  label: "+ Add First Question",
                  onClick: () => setRightMode("add"),
                }}
              />
            ) : (
              <div className="space-y-3.5">
                {attachedQuestions.map((q, idx) => {
                  const isEditingThis = editingQuestionId === q.id;
                  if (isEditingThis) {
                    return (
                      <QuestionEditorCard
                        key={q.id}
                        initialQuestion={q}
                        submitLabel="Update Question"
                        onCancel={() => setEditingQuestionId(null)}
                        onSave={async (updated) => {
                          const saved = await upsertQuestionAsync(updated);
                          if (saved.id !== q.id) {
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    questionIds: prev.questionIds.map((id) =>
                                      id === q.id ? saved.id : id
                                    ),
                                  }
                                : prev
                            );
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
                            Q{idx + 1}
                          </span>
                          <span className="bg-[#EFF7FF] text-[#0D5EF4] px-2.5 py-0.5 rounded-full">
                            {q.subject} • {q.topic}
                          </span>
                          <span className="bg-slate-100 text-[#5C6B7F] px-2.5 py-0.5 rounded-full">
                            {q.difficulty} (+{q.marks} / -{q.negativeMarks})
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveQuestion(idx, -1)}
                            title="Move up"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B1C39] disabled:opacity-35"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === attachedQuestions.length - 1}
                            onClick={() => moveQuestion(idx, 1)}
                            title="Move down"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B1C39] disabled:opacity-35"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRightMode("none");
                              setEditingQuestionId(q.id);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-3 py-1.5 rounded-full"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeQuestionFromPaper(q.id)}
                            title="Remove from this test paper"
                            className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-full"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm font-bold text-[#0B1C39]">
                        {q.questionText}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                        {q.options.map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className={`px-3 py-2 rounded-lg border ${
                              optIdx === q.correctOptionIndex
                                ? "bg-emerald-50 border-emerald-300 font-bold text-emerald-900"
                                : "bg-[#FAFCFF] border-slate-200 text-[#5C6B7F]"
                            }`}
                          >
                            ({String.fromCharCode(65 + optIdx)}) {opt}
                          </div>
                        ))}
                      </div>

                      {q.explanation && (
                        <p className="text-xs text-[#5C6B7F]">
                          <strong className="text-[#0B1C39]">
                            Explanation:
                          </strong>{" "}
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
