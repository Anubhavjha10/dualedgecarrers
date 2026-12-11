"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  FileQuestion,
  FolderPlus,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import TestBuilderStepper from "@/components/admin/TestBuilderStepper";
import { usePlatform } from "@/lib/context/PlatformContext";
import type {
  CourseMainCategory,
  TestDifficulty,
  TestPaper,
  TestQuestion,
} from "@/lib/types/platform";
import {
  buildAutoSlug,
  clearLocalBuilderDraft,
  collectKnownSubjects,
  createBlankTestPaper,
  normalizeSubjectLabel,
  parseSubjectList,
  readLocalBuilderDraft,
  serializeSubjectList,
  STANDARD_TEST_INSTRUCTIONS,
  writeLocalBuilderDraft,
} from "@/lib/utils/test-builder";

type WizardStep = 1 | 2 | 3 | 4;

function clampStep(val: number): WizardStep {
  if (val === 2 || val === 3 || val === 4) return val;
  return 1;
}

function mapTestCatToCourseCat(
  mc: "Engineering" | "Medical" | "Other"
): CourseMainCategory {
  if (mc === "Medical") return "Medical";
  if (mc === "Other") return "Technical";
  return "Engineering";
}

function AdminTestPaperWizardInner() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    authHydrated,
    testPapers,
    testCategories,
    courseSubCategories,
    addTestCategory,
    addCourseSubCategory,
    questions,
    upsertTestPaperAsync,
  } = usePlatform();

  const rawId = decodeURIComponent(params.id ?? "new");
  const isNew = rawId === "new";
  const stepQuery = Number(searchParams.get("step") ?? "0");

  const existingPaper = useMemo(
    () => (isNew ? undefined : testPapers.find((t) => t.id === rawId)),
    [isNew, testPapers, rawId]
  );

  const [currentStep, setCurrentStep] = useState<WizardStep>(() =>
    stepQuery >= 1 && stepQuery <= 4 ? clampStep(stepQuery) : 1
  );
  const [draft, setDraft] = useState<TestPaper | null>(() =>
    isNew ? createBlankTestPaper("") : null
  );
  const [restoredFromLocal, setRestoredFromLocal] = useState(false);
  const [localChecked, setLocalChecked] = useState(false);

  // Sync step from ?step= query parameter on client navigations
  useEffect(() => {
    if (stepQuery >= 1 && stepQuery <= 4) {
      setCurrentStep(clampStep(stepQuery));
    }
  }, [stepQuery]);

  // Client-only hydration of localStorage draft & backend paper (avoids SSR mismatch)
  useEffect(() => {
    if (localChecked) {
      if (!isNew && existingPaper && !draft) {
        setDraft({
          ...existingPaper,
          instructions: [...existingPaper.instructions],
          questionIds: [...existingPaper.questionIds],
        });
      }
      return;
    }

    const local = readLocalBuilderDraft(rawId);
    if (local?.paper) {
      setDraft({
        ...local.paper,
        instructions: [...(local.paper.instructions ?? [])],
        questionIds: [...(local.paper.questionIds ?? [])],
      });
      if (!(stepQuery >= 1 && stepQuery <= 4) && local.step) {
        setCurrentStep(clampStep(local.step));
      }
      setRestoredFromLocal(true);
      setLocalChecked(true);
      return;
    }

    if (isNew) {
      setDraft(
        createBlankTestPaper(
          courseSubCategories.Engineering[0] ??
            testCategories.Engineering[0] ??
            ""
        )
      );
      setLocalChecked(true);
      return;
    }

    if (existingPaper) {
      setDraft({
        ...existingPaper,
        instructions: [...existingPaper.instructions],
        questionIds: [...existingPaper.questionIds],
      });
      setLocalChecked(true);
    } else if (authHydrated) {
      setLocalChecked(true);
    }
  }, [
    localChecked,
    rawId,
    isNew,
    existingPaper,
    draft,
    stepQuery,
    authHydrated,
    courseSubCategories,
    testCategories,
  ]);

  // Auto-persist unsaved builder state to localStorage after initial hydration check
  useEffect(() => {
    if (!draft || !localChecked) return;
    writeLocalBuilderDraft(rawId, {
      paper: draft,
      step: currentStep,
      updatedAt: new Date().toISOString(),
    });
  }, [draft, currentStep, rawId, localChecked]);

  // Step 1 controls
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newInstruction, setNewInstruction] = useState("");

  // Step 2 controls
  const [customSubjectInput, setCustomSubjectInput] = useState("");

  // Save/status state
  const [saving, setSaving] = useState(false);
  const [openingSubject, setOpeningSubject] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error" | "info";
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

  const selectedSubjects = useMemo(
    () => (draft ? parseSubjectList(draft.subject) : []),
    [draft]
  );

  const knownSubjects = useMemo(
    () => collectKnownSubjects(testPapers, questions, selectedSubjects),
    [testPapers, questions, selectedSubjects]
  );

  const subjectStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        count: number;
        marks: number;
        easy: number;
        moderate: number;
        hard: number;
      }
    >();
    for (const sub of selectedSubjects) {
      map.set(sub.toLowerCase(), {
        label: sub,
        count: 0,
        marks: 0,
        easy: 0,
        moderate: 0,
        hard: 0,
      });
    }
    for (const q of attachedQuestions) {
      const subLabel = q.subject.trim() || "General";
      const key = subLabel.toLowerCase();
      const existing = map.get(key) ?? {
        label: subLabel,
        count: 0,
        marks: 0,
        easy: 0,
        moderate: 0,
        hard: 0,
      };
      existing.count += 1;
      existing.marks += q.marks || 0;
      if (q.difficulty === "Easy") existing.easy += 1;
      else if (q.difficulty === "Hard") existing.hard += 1;
      else existing.moderate += 1;
      map.set(key, existing);
    }
    return map;
  }, [selectedSubjects, attachedQuestions]);

  // Any attached questions whose subject wasn't listed in Step 2 yet
  const extraAttachedSubjects = useMemo(() => {
    const selectedKeys = new Set(selectedSubjects.map((s) => s.toLowerCase()));
    const extras: string[] = [];
    for (const [key, entry] of subjectStatsMap.entries()) {
      if (!selectedKeys.has(key) && entry.count > 0) {
        extras.push(entry.label);
      }
    }
    return extras;
  }, [selectedSubjects, subjectStatsMap]);

  if (!isNew && !draft) {
    if (!authHydrated || !localChecked) {
      return (
        <AdminShell
          title="Test Paper Builder"
          subtitle="Loading test paper details..."
        >
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-semibold text-[#5C6B7F] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#0D5EF4]" />
            <span>Loading test paper...</span>
          </div>
        </AdminShell>
      );
    }

    return (
      <AdminShell
        title="Test Paper Builder"
        subtitle="Multi-step test paper wizard and subject-wise question studio."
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

  const mappedCourseCat = mapTestCatToCourseCat(draft.mainCategory);
  const catList = Array.from(
    new Map(
      [
        ...(courseSubCategories[mappedCourseCat] || []),
        ...(testCategories[draft.mainCategory] || []),
        draft.examCategory.trim(),
      ]
        .filter(Boolean)
        .map((c) => [c.toLowerCase(), c])
    ).values()
  );

  const persistPaper = async (publishState: boolean): Promise<TestPaper | null> => {
    if (!draft.title.trim()) {
      setStatusBanner({
        type: "error",
        text: "Please enter a Test Paper Title in Step 1 before saving.",
      });
      setCurrentStep(1);
      return null;
    }

    if (publishState && attachedQuestions.length === 0) {
      setStatusBanner({
        type: "error",
        text: "Add at least 1 question before publishing live, or click Save Draft.",
      });
      return null;
    }

    setSaving(true);
    setStatusBanner(null);

    const resolvedSlug = buildAutoSlug(draft.slug.trim() || draft.title);
    const resolvedSubject =
      serializeSubjectList(selectedSubjects) ||
      Array.from(subjectStatsMap.values())
        .filter((s) => s.count > 0)
        .map((s) => s.label)
        .join(", ") ||
      "General";

    try {
      const saved = await upsertTestPaperAsync({
        ...draft,
        slug: resolvedSlug,
        subject: resolvedSubject,
        price: draft.isFree ? 0 : draft.price,
        isPublished: publishState,
        totalQuestions: attachedQuestions.length,
        maxMarks: totalMarks,
      });

      clearLocalBuilderDraft(rawId);
      clearLocalBuilderDraft(saved.id);
      setRestoredFromLocal(false);
      setDraft({
        ...saved,
        instructions: [...saved.instructions],
        questionIds: [...saved.questionIds],
      });

      setStatusBanner({
        type: "success",
        text: publishState
          ? "Test paper published live successfully!"
          : "Draft saved safely. You can continue editing anytime.",
      });

      if (isNew && saved.id !== "new") {
        router.replace(
          `/admin/tests/${encodeURIComponent(saved.id)}?step=${currentStep}`
        );
      }

      return saved;
    } catch (err) {
      setStatusBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to save test paper right now.",
      });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardLocalDraft = () => {
    clearLocalBuilderDraft(rawId);
    setRestoredFromLocal(false);
    if (isNew) {
      setDraft(
        createBlankTestPaper(
          courseSubCategories.Engineering[0] ??
            testCategories.Engineering[0] ??
            ""
        )
      );
    } else if (existingPaper) {
      setDraft({
        ...existingPaper,
        instructions: [...existingPaper.instructions],
        questionIds: [...existingPaper.questionIds],
      });
    }
    setStatusBanner({
      type: "info",
      text: "Local unsaved changes discarded.",
    });
  };

  const handleSaveNewCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    addTestCategory(draft.mainCategory, trimmed);
    addCourseSubCategory(mapTestCatToCourseCat(draft.mainCategory), trimmed);
    setDraft({ ...draft, examCategory: trimmed });
    setNewCategoryName("");
    setAddingCategory(false);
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

  const toggleSubjectChip = (subject: string) => {
    const key = subject.toLowerCase();
    const exists = selectedSubjects.some((s) => s.toLowerCase() === key);
    const nextList = exists
      ? selectedSubjects.filter((s) => s.toLowerCase() !== key)
      : [...selectedSubjects, subject];
    setDraft({ ...draft, subject: serializeSubjectList(nextList) });
  };

  const handleAddCustomSubject = () => {
    const formatted = normalizeSubjectLabel(customSubjectInput);
    if (!formatted) return;
    const key = formatted.toLowerCase();
    if (!selectedSubjects.some((s) => s.toLowerCase() === key)) {
      const existingCanonical = knownSubjects.find(
        (k) => k.toLowerCase() === key
      );
      setDraft({
        ...draft,
        subject: serializeSubjectList([
          ...selectedSubjects,
          existingCanonical || formatted,
        ]),
      });
    }
    setCustomSubjectInput("");
  };

  const moveSubjectOrder = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= selectedSubjects.length) return;
    const next = [...selectedSubjects];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setDraft({ ...draft, subject: serializeSubjectList(next) });
  };

  const goToStep = (next: WizardStep) => {
    if (next > 1 && !draft.title.trim()) {
      setStatusBanner({
        type: "error",
        text: "Please enter a Test Title in Step 1 first.",
      });
      setCurrentStep(1);
      return;
    }
    setStatusBanner(null);
    setCurrentStep(next);
  };

  const handleOpenSubjectStudio = async (subjectName: string) => {
    if (!draft.title.trim()) {
      setStatusBanner({
        type: "error",
        text: "Please enter a Test Title before opening subject question studio.",
      });
      setCurrentStep(1);
      return;
    }

    setOpeningSubject(subjectName);
    setStatusBanner(null);

    try {
      // Save current draft to backend first so paper UUID and selected subjects are synced
      let targetId = draft.id;
      const needsSync =
        isNew ||
        !existingPaper ||
        existingPaper.title !== draft.title ||
        existingPaper.subject !== draft.subject ||
        existingPaper.examCategory !== draft.examCategory;

      if (needsSync) {
        const saved = await upsertTestPaperAsync({
          ...draft,
          slug: buildAutoSlug(draft.slug.trim() || draft.title),
          subject: serializeSubjectList(selectedSubjects) || draft.subject,
          price: draft.isFree ? 0 : draft.price,
          totalQuestions: attachedQuestions.length,
          maxMarks: totalMarks,
        });
        clearLocalBuilderDraft(rawId);
        clearLocalBuilderDraft(saved.id);
        targetId = saved.id;
      }

      router.push(
        `/admin/tests/${encodeURIComponent(targetId)}/subjects/${encodeURIComponent(subjectName)}`
      );
    } catch (err) {
      setStatusBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not save draft before opening subject workspace.",
      });
      setOpeningSubject(null);
    }
  };

  const allStep3Subjects = [...selectedSubjects, ...extraAttachedSubjects];

  return (
    <AdminShell
      title={isNew ? "Create Test Paper" : draft.title || "Test Paper Builder"}
      subtitle="Step-by-step test setup, consistent subject tagging, draft workflow, and per-subject question authoring."
    >
      <div className="space-y-5 max-w-6xl">
        {/* Shared 4-Step Wizard Header + Draft/Publish Controls */}
        <TestBuilderStepper
          currentStep={currentStep}
          onStepChange={goToStep}
          isPublished={draft.isPublished}
          isNew={isNew}
          slug={draft.slug}
          questionCount={attachedQuestions.length}
          totalMarks={totalMarks}
          durationMinutes={draft.durationMinutes}
          saving={saving}
          onSaveDraft={() => void persistPaper(false)}
          onPublish={() => void persistPaper(true)}
        />

        {/* Local Draft Restored Indicator */}
        {restoredFromLocal && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-amber-900">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Unsaved draft changes restored automatically from your browser.
              </span>
            </div>
            <button
              type="button"
              onClick={handleDiscardLocalDraft}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-[11px] font-bold"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Discard Local Draft</span>
            </button>
          </div>
        )}

        {/* Action Status Banner */}
        {statusBanner && (
          <div
            className={`rounded-2xl border px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              statusBanner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : statusBanner.type === "info"
                  ? "bg-[#EFF7FF] border-blue-200 text-[#0B1C39]"
                  : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2">
              {statusBanner.type === "error" ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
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

        {/* ============================================================
            STEP 1: PAPER SETUP & EXAM CATEGORY DROPDOWN
           ============================================================ */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0B1C39]">
                    Step 1: Paper Configuration &amp; Exam Categories
                  </h2>
                  <p className="text-xs text-[#5C6B7F]">
                    Configure test details, choose Exam Category (Engineering, Medical, Other) &amp; Sub-Category, set duration, and define rules.
                  </p>
              </div>
              <span className="text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1 rounded-full">
                {draft.isPublished ? "Status: Published" : "Status: Draft"}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Core Fields */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                    Test Paper Title *
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                    placeholder="e.g., JEE Main 2026 Full Mock Test #1"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                    URL Slug (auto-generated from title if blank)
                  </label>
                  <input
                    type="text"
                    value={draft.slug}
                    onChange={(e) =>
                      setDraft({ ...draft, slug: e.target.value })
                    }
                    placeholder="e.g., jee-main-2026-full-mock-1"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                      Exam Category *
                    </label>
                    <select
                      value={draft.mainCategory}
                      onChange={(e) => {
                        const mc = e.target.value as
                          | "Engineering"
                          | "Medical"
                          | "Other";
                        const mappedMc = mapTestCatToCourseCat(mc);
                        setDraft({
                          ...draft,
                          mainCategory: mc,
                          examCategory:
                            courseSubCategories[mappedMc]?.[0] ??
                            testCategories[mc]?.[0] ??
                            "",
                        });
                        setAddingCategory(false);
                      }}
                      className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    >
                      <option value="Engineering">Engineering</option>
                      <option value="Medical">Medical</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                      Exam Sub-Category *
                    </label>
                    {!addingCategory ? (
                      <div className="flex gap-2">
                        <select
                          value={draft.examCategory}
                          onChange={(e) => {
                            if (e.target.value === "__new__") {
                              setAddingCategory(true);
                            } else {
                              setDraft({
                                ...draft,
                                examCategory: e.target.value,
                              });
                            }
                          }}
                          className="flex-1 rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                        >
                          <option value="">Select Sub-Category...</option>
                          {catList.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                          <option value="__new__">
                            + Add New Sub-Category...
                          </option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setAddingCategory(true)}
                          title="Create new exam sub-category"
                          className="px-3 rounded-xl bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold shrink-0"
                        >
                          <FolderPlus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveNewCategory();
                            }
                          }}
                          placeholder={`New ${draft.mainCategory} sub-category...`}
                          className="flex-1 rounded-xl bg-white border-2 border-[#0D5EF4] px-3 py-2 text-sm text-[#0B1C39] focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={handleSaveNewCategory}
                          className="px-3.5 py-2 rounded-xl bg-[#0D5EF4] text-white text-xs font-bold shrink-0"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingCategory(false);
                            setNewCategoryName("");
                          }}
                          className="px-2.5 py-2 rounded-xl bg-slate-100 text-[#5C6B7F] text-xs font-bold shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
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
                      className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={draft.durationMinutes}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          durationMinutes: Math.max(
                            1,
                            Number(e.target.value) || 30
                          ),
                        })
                      }
                      className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                      Exam Year
                    </label>
                    <input
                      type="text"
                      value={draft.examYear}
                      onChange={(e) =>
                        setDraft({ ...draft, examYear: e.target.value })
                      }
                      placeholder="2026"
                      className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Pricing & Flags */}
                <div className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B1C39] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isFree}
                        onChange={(e) =>
                          setDraft({ ...draft, isFree: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#0D5EF4]"
                      />
                      <span>Free Mock Test (No payment required)</span>
                    </label>

                    {!draft.isFree && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#5C6B7F]">
                          Price ₹
                        </span>
                        <input
                          type="number"
                          min={1}
                          value={draft.price}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              price: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-28 rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-sm font-bold text-[#0B1C39]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-5 pt-2.5 border-t border-slate-200/70 text-xs font-semibold text-[#0B1C39]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.isFeatured)}
                        onChange={(e) =>
                          setDraft({ ...draft, isFeatured: e.target.checked })
                        }
                        className="accent-[#0D5EF4]"
                      />
                      <span>Mark as Featured Mock Test</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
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

              {/* Right Column: Exam Instructions */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 sm:p-5 space-y-3 h-full flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                      Exam Instructions ({draft.instructions.length})
                    </h3>
                    {draft.instructions.length === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            instructions: [...STANDARD_TEST_INSTRUCTIONS],
                          })
                        }
                        className="text-[11px] font-bold text-[#0D5EF4] hover:underline"
                      >
                        + Fill Standard Rules
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 flex-1 max-h-72 overflow-y-auto clean-scrollbar pr-1">
                    {draft.instructions.length === 0 ? (
                      <p className="text-xs text-[#5C6B7F] py-6 text-center">
                        No instructions yet. Add custom exam guidelines below or fill standard rules.
                      </p>
                    ) : (
                      draft.instructions.map((inst, i) => (
                        <div
                          key={i}
                          className="flex items-start justify-between gap-2.5 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs text-[#0B1C39]"
                        >
                          <span className="font-bold text-[#0D5EF4] shrink-0">
                            {i + 1}.
                          </span>
                          <span className="flex-1 leading-relaxed">{inst}</span>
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
                      ))
                    )}
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-200">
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
                      placeholder="Add exam instruction..."
                      className="flex-1 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addInstructionLine}
                      className="px-3.5 py-2 rounded-xl bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 1 Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={saving}
                onClick={() => void persistPaper(false)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39]"
              >
                <Save className="w-4 h-4" />
                <span>Save as Draft</span>
              </button>

              <button
                type="button"
                onClick={() => goToStep(2)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
              >
                <span>Next: Select Subjects</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            STEP 2: SELECT & DEFINE SUBJECTS (CONSISTENT TAGS)
           ============================================================ */}
        {currentStep === 2 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0B1C39]">
                  Step 2: Choose Subjects for This Test Paper
                </h2>
                <p className="text-xs text-[#5C6B7F]">
                  Pick subjects consistently from your backend subject pool or add a new subject chip. You&apos;ll author questions per subject in Step 3.
                </p>
              </div>
              <span className="text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1 rounded-full">
                {selectedSubjects.length} Selected
              </span>
            </div>

            {/* Add Custom Subject Input */}
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 sm:p-5 space-y-3">
              <label className="block text-xs font-bold text-[#5C6B7F]">
                Add a Subject to This Test Paper
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={customSubjectInput}
                  onChange={(e) => setCustomSubjectInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomSubject();
                    }
                  }}
                  placeholder="Type subject name (e.g. Physics, Organic Chemistry, Aptitude)..."
                  className="flex-1 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSubject}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Subject</span>
                </button>
              </div>

              {/* Dynamic Available Subjects Chips from Backend */}
              <div className="pt-2 space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Existing Subjects from Your Platform ({knownSubjects.length})
                </span>
                {knownSubjects.length === 0 ? (
                  <p className="text-xs text-[#5C6B7F]">
                    No prior subjects found in existing tests or questions yet — type your first subject above to add it!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {knownSubjects.map((sub) => {
                      const active = selectedSubjects.some(
                        (s) => s.toLowerCase() === sub.toLowerCase()
                      );
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => toggleSubjectChip(sub)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                            active
                              ? "bg-[#0D5EF4] border-[#0D5EF4] text-white shadow-xs"
                              : "bg-white border-slate-200 text-[#0B1C39] hover:border-[#0D5EF4] hover:text-[#0D5EF4]"
                          }`}
                        >
                          {active ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 opacity-70" />
                          )}
                          <span>{sub}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Ordered Selected Subjects */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Selected Subjects Order (Shown as Exam Tabs)
                </h3>
                <span className="text-[11px] text-[#5C6B7F]">
                  Reorder tabs or remove subjects before authoring questions
                </span>
              </div>

              {selectedSubjects.length === 0 ? (
                <EmptyState
                  icon={Tag}
                  title="No subjects added to this test paper yet"
                  description="Select one or more subjects above, or type a new subject name to begin."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedSubjects.map((sub, idx) => {
                    const stats = subjectStatsMap.get(sub.toLowerCase());
                    const qCount = stats?.count ?? 0;
                    return (
                      <div
                        key={sub}
                        className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3 shadow-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[#EFF7FF] text-[#0D5EF4] text-[11px] font-extrabold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="text-sm font-bold text-[#0B1C39] truncate">
                              {sub}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5C6B7F] mt-1 pl-8">
                            {qCount} question(s) added
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSubjectOrder(idx, -1)}
                            title="Move left / up"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B1C39] disabled:opacity-35"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedSubjects.length - 1}
                            onClick={() => moveSubjectOrder(idx, 1)}
                            title="Move right / down"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0B1C39] disabled:opacity-35"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSubjectChip(sub)}
                            title="Remove subject"
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 2 Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Paper Setup</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void persistPaper(false)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39]"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedSubjects.length === 0) {
                      setStatusBanner({
                        type: "error",
                        text: "Please add at least one subject before moving to Subject Question Authoring.",
                      });
                      return;
                    }
                    goToStep(3);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                >
                  <span>Next: Subject Questions Hub</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            STEP 3: SUBJECT-WISE QUESTION HUB
           ============================================================ */}
        {currentStep === 3 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0B1C39]">
                  Step 3: Subject-Wise Question Studio
                </h2>
                <p className="text-xs text-[#5C6B7F]">
                  Select a subject below to open its dedicated question workspace — author MCQs, upload CSV, or pick from your library with the subject pre-locked.
                </p>
              </div>
              <span className="text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1 rounded-full">
                {attachedQuestions.length} Total Questions • {totalMarks} Marks
              </span>
            </div>

            {allStep3Subjects.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No subjects selected for this test paper"
                description="Go back to Step 2 and select or add the subjects you want to include in this test paper."
                action={{
                  label: "← Go to Step 2: Select Subjects",
                  onClick: () => setCurrentStep(2),
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allStep3Subjects.map((sub, idx) => {
                  const stats = subjectStatsMap.get(sub.toLowerCase()) ?? {
                    label: sub,
                    count: 0,
                    marks: 0,
                    easy: 0,
                    moderate: 0,
                    hard: 0,
                  };
                  const isBusy = openingSubject === sub;
                  const hasQuestions = stats.count > 0;
                  const isUnlistedExtra =
                    !selectedSubjects.some(
                      (s) => s.toLowerCase() === sub.toLowerCase()
                    );

                  return (
                    <div
                      key={sub}
                      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                        hasQuestions
                          ? "bg-white border-emerald-200 shadow-xs"
                          : "bg-[#FAFCFF] border-slate-200"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                              {isUnlistedExtra
                                ? "Attached Question Subject"
                                : `Subject ${idx + 1}`}
                            </span>
                            <h3 className="text-base font-bold text-[#0B1C39] mt-0.5">
                              {sub}
                            </h3>
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                              hasQuestions
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {hasQuestions ? `${stats.count} Qs Ready` : "Pending"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-xl bg-[#F3F6FA] px-3 py-2">
                            <span className="text-[#5C6B7F] block text-[11px]">
                              Questions
                            </span>
                            <span className="font-bold text-[#0B1C39] text-sm">
                              {stats.count}
                            </span>
                          </div>
                          <div className="rounded-xl bg-[#F3F6FA] px-3 py-2">
                            <span className="text-[#5C6B7F] block text-[11px]">
                              Max Marks
                            </span>
                            <span className="font-bold text-[#0B1C39] text-sm">
                              {stats.marks}
                            </span>
                          </div>
                        </div>

                        {hasQuestions && (
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#5C6B7F]">
                            {stats.easy > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                Easy: {stats.easy}
                              </span>
                            )}
                            {stats.moderate > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                                Moderate: {stats.moderate}
                              </span>
                            )}
                            {stats.hard > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                                Hard: {stats.hard}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(openingSubject)}
                        onClick={() => void handleOpenSubjectStudio(sub)}
                        className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-colors disabled:opacity-60 ${
                          hasQuestions
                            ? "bg-[#EFF7FF] hover:bg-[#0D5EF4] text-[#0D5EF4] hover:text-white"
                            : "bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white shadow-xs"
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Layers className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isBusy
                            ? "Opening Workspace..."
                            : hasQuestions
                              ? `Manage ${sub} Questions`
                              : `Add ${sub} Questions`}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Step 3 Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Subjects</span>
              </button>

              <button
                type="button"
                onClick={() => goToStep(4)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
              >
                <span>Next: Review &amp; Publish</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            STEP 4: FINAL REVIEW, SAVE AS DRAFT OR PUBLISH LIVE
           ============================================================ */}
        {currentStep === 4 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0B1C39]">
                  Step 4: Final Review, Draft &amp; Publish
                </h2>
                <p className="text-xs text-[#5C6B7F]">
                  Verify subject counts, total marks, and exam configuration before publishing live to students.
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  draft.isPublished
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {draft.isPublished ? "Currently Published" : "Currently Draft"}
              </span>
            </div>

            {attachedQuestions.length === 0 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 font-semibold">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    This paper currently has 0 questions. Save it as a Draft now or go back to Step 3 to add subject questions before publishing.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100"
                >
                  Open Step 3
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Metadata Summary */}
              <div className="lg:col-span-5 rounded-2xl bg-[#FAFCFF] border border-slate-200 p-5 space-y-3 text-xs sm:text-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Paper Summary
                </h3>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-3">
                    <span className="text-[#5C6B7F]">Title</span>
                    <span className="font-bold text-[#0B1C39] text-right">
                      {draft.title || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#5C6B7F]">Category &amp; Sub-Category</span>
                    <span className="font-bold text-[#0D5EF4] text-right">
                      {draft.mainCategory} • {draft.examCategory || "Unassigned"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#5C6B7F]">Duration</span>
                    <span className="font-bold text-[#0B1C39]">
                      {draft.durationMinutes} min
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#5C6B7F]">Difficulty &amp; Year</span>
                    <span className="font-bold text-[#0B1C39]">
                      {draft.difficulty} • {draft.examYear}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#5C6B7F]">Pricing</span>
                    <span className="font-bold text-[#0B1C39]">
                      {draft.isFree ? "Free Mock Test" : `₹${draft.price}`}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#5C6B7F]">Instructions</span>
                    <span className="font-bold text-[#0B1C39]">
                      {draft.instructions.length} rule(s)
                    </span>
                  </div>
                </div>
              </div>

              {/* Subject Breakdown Table */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 overflow-hidden">
                <div className="bg-[#FAFCFF] px-5 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                    Subject-Wise Breakdown
                  </h3>
                  <span className="text-xs font-bold text-[#0B1C39]">
                    {attachedQuestions.length} Questions • {totalMarks} Marks
                  </span>
                </div>
                {allStep3Subjects.length === 0 ? (
                  <p className="text-xs text-[#5C6B7F] p-5 text-center">
                    No subjects configured yet.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[#5C6B7F]">
                      <tr>
                        <th className="py-2.5 px-4">Subject</th>
                        <th className="py-2.5 px-4">Questions</th>
                        <th className="py-2.5 px-4">Total Marks</th>
                        <th className="py-2.5 px-4 text-right">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allStep3Subjects.map((sub) => {
                        const s = subjectStatsMap.get(sub.toLowerCase());
                        const count = s?.count ?? 0;
                        return (
                          <tr key={sub}>
                            <td className="py-3 px-4 font-bold text-[#0B1C39]">
                              {sub}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`font-bold px-2.5 py-0.5 rounded-full ${
                                  count > 0
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {count} Qs
                              </span>
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#5C6B7F]">
                              {s?.marks ?? 0} Marks
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => void handleOpenSubjectStudio(sub)}
                                className="text-xs font-bold text-[#0D5EF4] hover:underline"
                              >
                                Manage →
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Step 4 Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Subject Hub</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isNew && draft.slug && draft.isPublished && (
                  <Link
                    href={`/test-papers/${draft.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs sm:text-sm font-bold"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Preview Exam</span>
                  </Link>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void persistPaper(false)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200 disabled:opacity-60 text-xs sm:text-sm font-bold text-[#0B1C39]"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Save as Draft</span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void persistPaper(true)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>
                    {draft.isPublished ? "Save & Update Live" : "Save & Publish Live"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

export default function AdminTestPaperBuilderPage() {
  return (
    <Suspense
      fallback={
        <AdminShell
          title="Test Paper Builder"
          subtitle="Loading multi-step builder..."
        >
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-semibold text-[#5C6B7F]">
            Loading Test Paper Builder...
          </div>
        </AdminShell>
      }
    >
      <AdminTestPaperWizardInner />
    </Suspense>
  );
}
