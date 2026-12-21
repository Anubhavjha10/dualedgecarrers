"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Edit3,
  FileCheck2,
  FileQuestion,
  FolderPlus,
  HelpCircle,
  Layers,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import MathText from "@/components/ui/MathText";
import QuestionEditorCard from "@/components/admin/QuestionEditorCard";
import CsvImportPanel from "@/components/admin/CsvImportPanel";
import { usePlatform } from "@/lib/context/PlatformContext";
import type {
  TestPaper,
  TestQuestion,
  TestSeriesBundle,
} from "@/lib/types/platform";

export type TestsStudioTab = "papers" | "series" | "questions" | "categories";

export default function AdminTestsStudio({
  initialTab = "papers",
}: {
  initialTab?: TestsStudioTab;
}) {
  const router = useRouter();
  const {
    testPapers,
    testCategories,
    addTestCategory,
    deleteTestCategory,
    upsertTestPaper,
    deleteTestPaperAsync,
    questions,
    upsertQuestionAsync,
    deleteQuestion,
    bulkImportQuestionsAsync,
    testSeries,
    upsertTestSeries,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<TestsStudioTab>(initialTab);

  // Test Papers filters
  const [paperSearch, setPaperSearch] = useState("");
  const [paperStream, setPaperStream] = useState<
    "All" | "Engineering" | "Medical" | "Other"
  >("All");
  const [paperPricing, setPaperPricing] = useState<"all" | "free" | "paid">(
    "all"
  );
  const [paperStatus, setPaperStatus] = useState<"all" | "published" | "draft">(
    "all"
  );
  const [deletingPaper, setDeletingPaper] = useState<TestPaper | null>(null);
  const [isDeletingPaper, setIsDeletingPaper] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleConfirmDeletePaper = async () => {
    if (!deletingPaper || isDeletingPaper) return;
    setIsDeletingPaper(true);
    try {
      const msg = await deleteTestPaperAsync(deletingPaper.id);
      setToast({ type: "success", message: msg || "Test paper deleted" });
      setDeletingPaper(null);
    } catch (err) {
      setToast({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to delete test paper.",
      });
    } finally {
      setIsDeletingPaper(false);
    }
  };

  // Question Library state
  const [qSearch, setQSearch] = useState("");
  const [qSubject, setQSubject] = useState("All");
  const [qDifficulty, setQDifficulty] = useState("All");
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<TestQuestion | null>(
    null
  );
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [libraryNotice, setLibraryNotice] = useState("");

  // Test Series modal state
  const [editingSeries, setEditingSeries] = useState<TestSeriesBundle | null>(
    null
  );
  const [seriesPaperSearch, setSeriesPaperSearch] = useState("");

  // Exam Categories state
  const [catGroup, setCatGroup] = useState<"Engineering" | "Medical" | "Other">(
    "Engineering"
  );
  const [catName, setCatName] = useState("");

  const filteredPapers = useMemo(() => {
    const q = paperSearch.trim().toLowerCase();
    return testPapers.filter((t) => {
      const matchStream =
        paperStream === "All" || t.mainCategory === paperStream;
      const matchPricing =
        paperPricing === "all" ||
        (paperPricing === "free" && t.isFree) ||
        (paperPricing === "paid" && !t.isFree);
      const matchStatus =
        paperStatus === "all" ||
        (paperStatus === "published" && t.isPublished) ||
        (paperStatus === "draft" && !t.isPublished);
      const matchQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.examCategory.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q);
      return matchStream && matchPricing && matchStatus && matchQuery;
    });
  }, [testPapers, paperStream, paperPricing, paperStatus, paperSearch]);

  const availableSubjects = useMemo(
    () =>
      Array.from(
        new Set(questions.map((q) => q.subject.trim()).filter(Boolean))
      ).sort(),
    [questions]
  );

  const filteredQuestions = useMemo(() => {
    const q = qSearch.trim().toLowerCase();
    return questions.filter((item) => {
      const matchSub = qSubject === "All" || item.subject === qSubject;
      const matchDiff =
        qDifficulty === "All" || item.difficulty === qDifficulty;
      const matchQuery =
        !q ||
        item.questionText.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchSub && matchDiff && matchQuery;
    });
  }, [questions, qSubject, qDifficulty, qSearch]);

  const openSeriesModal = (bundle?: TestSeriesBundle) => {
    setSeriesPaperSearch("");
    setEditingSeries(
      bundle
        ? { ...bundle, testPaperIds: [...bundle.testPaperIds] }
        : {
            id: `ts-${Date.now()}`,
            title: "",
            category: "Engineering",
            description: "",
            testPaperIds: [],
            originalPrice: 999,
            discountedPrice: 599,
            isPublished: true,
          }
    );
  };

  const toggleSeriesPaper = (id: string) => {
    if (!editingSeries) return;
    const exists = editingSeries.testPaperIds.includes(id);
    setEditingSeries({
      ...editingSeries,
      testPaperIds: exists
        ? editingSeries.testPaperIds.filter((p) => p !== id)
        : [...editingSeries.testPaperIds, id],
    });
  };

  const handleSaveSeries = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeries || !editingSeries.title.trim()) return;
    upsertTestSeries(editingSeries);
    setEditingSeries(null);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    addTestCategory(catGroup, catName);
    setCatName("");
  };

  const totalCategoryCount =
    testCategories.Engineering.length +
    testCategories.Medical.length +
    testCategories.Other.length;

  const seriesSelectedPapersValue = useMemo(() => {
    if (!editingSeries) return 0;
    return editingSeries.testPaperIds.reduce((sum, pid) => {
      const found = testPapers.find((tp) => tp.id === pid);
      return sum + (found?.price ?? 0);
    }, 0);
  }, [editingSeries, testPapers]);

  const filteredSeriesModalPapers = useMemo(() => {
    const q = seriesPaperSearch.trim().toLowerCase();
    return testPapers.filter(
      (tp) =>
        !q ||
        tp.title.toLowerCase().includes(q) ||
        tp.examCategory.toLowerCase().includes(q)
    );
  }, [testPapers, seriesPaperSearch]);

  return (
    <AdminShell
      title="Tests & Series Studio"
      subtitle="Build test papers with inline MCQ authoring, manage test series bundles, reuse questions, and organize exam categories."
    >
      <div className="space-y-6">
        {/* Top Unified Studio Navigation Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {
                  id: "papers",
                  label: "Test Papers",
                  count: testPapers.length,
                  icon: FileQuestion,
                },
                {
                  id: "series",
                  label: "Test Series Bundles",
                  count: testSeries.length,
                  icon: FileCheck2,
                },
                {
                  id: "questions",
                  label: "Question Library",
                  count: questions.length,
                  icon: HelpCircle,
                },
                {
                  id: "categories",
                  label: "Exam Categories",
                  count: totalCategoryCount,
                  icon: Layers,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    active
                      ? "bg-[#0D5EF4] text-white shadow-sm"
                      : "text-[#5C6B7F] hover:bg-[#F3F6FA] hover:text-[#0B1C39]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-[#5C6B7F]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <Link
            href="/admin/tests/new"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Test Paper</span>
          </Link>
        </div>

        {/* TAB 1: TEST PAPERS */}
        {activeTab === "papers" && (
          <div className="space-y-5">
            {/* Search & Filters */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(["All", "Engineering", "Medical", "Other"] as const).map(
                  (stream) => (
                    <button
                      key={stream}
                      type="button"
                      onClick={() => setPaperStream(stream)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
                        paperStream === stream
                          ? "bg-[#0D5EF4] text-white"
                          : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                      }`}
                    >
                      {stream}
                    </button>
                  )
                )}

                <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

                {(["all", "free", "paid"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPaperPricing(p)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-colors ${
                      paperPricing === p
                        ? "bg-[#EFF7FF] text-[#0D5EF4] border border-[#0D5EF4]/40"
                        : "bg-slate-100 text-[#5C6B7F]"
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

                {(["all", "published", "draft"] as const).map((st) => {
                  const count =
                    st === "draft"
                      ? testPapers.filter((t) => !t.isPublished).length
                      : st === "published"
                        ? testPapers.filter((t) => t.isPublished).length
                        : null;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPaperStatus(st)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-colors ${
                        paperStatus === st
                          ? st === "draft"
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-[#5C6B7F]"
                      }`}
                    >
                      {st === "all"
                        ? "All Status"
                        : `${st}${count !== null ? ` (${count})` : ""}`}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={paperSearch}
                  onChange={(e) => setPaperSearch(e.target.value)}
                  placeholder="Search test title or category..."
                  className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>
            </div>

            {filteredPapers.length === 0 ? (
              <EmptyState
                icon={FileQuestion}
                title={
                  testPapers.length === 0
                    ? "No test papers created yet"
                    : "No test papers match your current filter"
                }
                description={
                  testPapers.length === 0
                    ? 'Click "New Test Paper" above to create your first test paper and add MCQ questions.'
                    : "Try clearing the search bar or switching stream and pricing filters."
                }
              />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                      <tr>
                        <th className="py-3.5 px-5">Test Title</th>
                        <th className="py-3.5 px-5">Category &amp; Sub-Category</th>
                        <th className="py-3.5 px-5">Questions &amp; Marks</th>
                        <th className="py-3.5 px-5">Pricing</th>
                        <th className="py-3.5 px-5">Visibility</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPapers.map((t) => {
                        const builderHref = `/admin/tests/${encodeURIComponent(t.id)}`;
                        return (
                          <tr
                            key={t.id}
                            onClick={() => router.push(builderHref)}
                            className="cursor-pointer hover:bg-[#FAFCFF] transition-colors align-middle"
                          >
                            <td className="py-4 px-5 max-w-xs">
                              <div className="font-bold text-[#0B1C39] truncate">
                                {t.title}
                              </div>
                              <div className="text-xs text-[#5C6B7F] mt-0.5 truncate">
                                {t.subject || "General"} • {t.examYear} •{" "}
                                {t.difficulty}
                              </div>
                            </td>

                            <td className="py-4 px-5 whitespace-nowrap text-xs">
                              <span className="font-bold text-[#0D5EF4] block">
                                {t.mainCategory}
                              </span>
                              <span className="text-[#5C6B7F]">
                                {t.examCategory || "—"}
                              </span>
                            </td>

                            <td className="py-4 px-5 whitespace-nowrap text-xs">
                              <div className="font-bold text-[#0B1C39]">
                                {t.questionIds.length || t.totalQuestions} Qs •{" "}
                                {t.maxMarks} Marks
                              </div>
                              <div className="text-[#5C6B7F]">
                                {t.durationMinutes} min
                              </div>
                            </td>

                            <td className="py-4 px-5 whitespace-nowrap">
                              <span
                                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                  t.isFree
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {t.isFree ? "Free" : `₹${t.price}`}
                              </span>
                            </td>

                            <td
                              className="py-4 px-5 whitespace-nowrap space-x-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  upsertTestPaper({
                                    ...t,
                                    isPublished: !t.isPublished,
                                  })
                                }
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                  t.isPublished
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {t.isPublished ? "Published" : "Draft"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  upsertTestPaper({
                                    ...t,
                                    isFeatured: !t.isFeatured,
                                  })
                                }
                                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                  t.isFeatured
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                <Star className="w-3 h-3" />
                                <span>Featured</span>
                              </button>
                            </td>

                            <td
                              className="py-4 px-5 text-right whitespace-nowrap space-x-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Link
                                href={builderHref}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-[#0D5EF4] hover:text-white px-3.5 py-1.5 rounded-full transition-colors"
                              >
                                <span>Open Builder</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setDeletingPaper(t)}
                                title="Delete Test Paper"
                                className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-full transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TEST SERIES BUNDLES */}
        {activeTab === "series" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#5C6B7F]">
                Active Bundles:{" "}
                <strong className="text-[#0B1C39]">{testSeries.length}</strong>
              </p>
              <button
                type="button"
                onClick={() => openSeriesModal()}
                className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
              >
                <Plus className="w-4 h-4" />
                <span>Create Test Series</span>
              </button>
            </div>

            {testSeries.length === 0 ? (
              <EmptyState
                icon={FileCheck2}
                title="No test series bundles created yet"
                description="Bundle multiple Engineering or Medical test papers into discounted test series packages."
                action={{
                  label: "Create Test Series",
                  onClick: () => openSeriesModal(),
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {testSeries.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                            {b.category}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              upsertTestSeries({
                                ...b,
                                isPublished: !b.isPublished,
                              })
                            }
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              b.isPublished
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {b.isPublished ? "Published" : "Draft"}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => openSeriesModal(b)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1.5 rounded-full hover:bg-blue-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>

                      <h3 className="text-lg font-bold text-[#0B1C39]">
                        {b.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5C6B7F]">
                        {b.description || "No description provided."}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm font-bold">
                      <span className="text-[#5C6B7F]">
                        {b.testPaperIds.length} Test Paper(s)
                      </span>
                      <div>
                        <span className="text-[#0B1C39]">
                          ₹{b.discountedPrice.toLocaleString("en-IN")}
                        </span>
                        {b.originalPrice > b.discountedPrice && (
                          <span className="ml-2 text-xs text-slate-400 line-through font-normal">
                            ₹{b.originalPrice.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: QUESTION LIBRARY */}
        {activeTab === "questions" && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={qSubject}
                    onChange={(e) => setQSubject(e.target.value)}
                    className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39]"
                  >
                    <option value="All">All Subjects</option>
                    {availableSubjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>

                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value)}
                    className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39]"
                  >
                    <option value="All">All Difficulties</option>
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Hard">Hard</option>
                  </select>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={qSearch}
                      onChange={(e) => setQSearch(e.target.value)}
                      placeholder="Search question or topic..."
                      className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-9 pr-4 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCsvPanel((prev) => !prev);
                      setShowAddQuestion(false);
                      setEditingQuestion(null);
                    }}
                    className="inline-flex items-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold px-4 py-2.5 rounded-full"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Bulk CSV Import</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(null);
                      setShowCsvPanel(false);
                      setShowAddQuestion(true);
                    }}
                    className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2.5 rounded-full"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>
              </div>
            </div>

            {libraryNotice && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800">
                {libraryNotice}
              </div>
            )}

            {showCsvPanel && (
              <CsvImportPanel
                actionLabel="Import to Library"
                onClose={() => setShowCsvPanel(false)}
                onImport={async (parsed) => {
                  const saved = await bulkImportQuestionsAsync(parsed);
                  setLibraryNotice(
                    `Imported ${saved.length} question(s) into Question Library.`
                  );
                  setShowCsvPanel(false);
                }}
              />
            )}

            {(showAddQuestion || editingQuestion) && (
              <QuestionEditorCard
                key={editingQuestion?.id ?? "new-library-q"}
                initialQuestion={editingQuestion ?? undefined}
                subjectOptions={availableSubjects}
                allowAddAnother={!editingQuestion}
                submitLabel={editingQuestion ? "Update Question" : "Save Question"}
                onCancel={() => {
                  setShowAddQuestion(false);
                  setEditingQuestion(null);
                }}
                onSave={async (q, addAnother) => {
                  await upsertQuestionAsync(q);
                  setLibraryNotice(
                    editingQuestion
                      ? "Question updated."
                      : "Question added to Question Library."
                  );
                  if (!addAnother) {
                    setShowAddQuestion(false);
                    setEditingQuestion(null);
                  }
                }}
              />
            )}

            {filteredQuestions.length === 0 ? (
              <EmptyState
                icon={HelpCircle}
                title={
                  questions.length === 0
                    ? "No questions in the library yet"
                    : "No questions match your filter"
                }
                description={
                  questions.length === 0
                    ? 'Use "Add Question" or "Bulk CSV Import" above, or author questions inside any Test Paper.'
                    : "Try clearing your search or switching subject and difficulty filters."
                }
              />
            ) : (
              <div className="space-y-3">
                {filteredQuestions.map((q, idx) => (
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

                      <div className="space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddQuestion(false);
                            setShowCsvPanel(false);
                            setEditingQuestion({ ...q });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1 rounded-full"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteQuestion(q.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-bold text-[#0B1C39]">
                      <MathText text={q.questionText} />
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                      {q.options.map((opt, optIdx) => (
                        <div
                          key={optIdx}
                          className={`px-3 py-2 rounded-lg border flex items-start gap-1.5 ${
                            optIdx === q.correctOptionIndex
                              ? "bg-emerald-50 border-emerald-300 font-bold text-emerald-900"
                              : "bg-[#FAFCFF] border-slate-200 text-[#5C6B7F]"
                          }`}
                        >
                          <span className="shrink-0">
                            ({String.fromCharCode(65 + optIdx)})
                          </span>
                          <span className="min-w-0 flex-1">
                            <MathText text={opt} />
                          </span>
                        </div>
                      ))}
                    </div>

                    {q.explanation && (
                      <p className="text-xs text-[#5C6B7F]">
                        <strong className="text-[#0B1C39]">Explanation:</strong>{" "}
                        <MathText text={q.explanation} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: EXAM CATEGORIES */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddCategory}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
            >
              <div className="sm:w-48">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Exam Category
                </label>
                <select
                  value={catGroup}
                  onChange={(e) =>
                    setCatGroup(
                      e.target.value as "Engineering" | "Medical" | "Other"
                    )
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Medical">Medical</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  New Exam Sub-Category
                </label>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g., JEE Main, NEET UG, CUET..."
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Add Sub-Category</span>
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(["Engineering", "Medical", "Other"] as const).map((grp) => (
                <div
                  key={grp}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
                >
                  <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
                    {grp} ({testCategories[grp].length})
                  </h2>
                  <div className="mt-4 space-y-2 text-sm">
                    {testCategories[grp].length === 0 ? (
                      <p className="text-xs text-[#5C6B7F]">
                        No exam sub-categories added yet.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {testCategories[grp].map((cat) => (
                          <li
                            key={cat}
                            className="px-3.5 py-2.5 rounded-xl bg-[#FAFCFF] border border-slate-200/80 flex items-center justify-between gap-2 font-semibold text-[#0B1C39]"
                          >
                            <span className="truncate">{cat}</span>
                            <button
                              type="button"
                              onClick={() => deleteTestCategory(grp, cat)}
                              title={`Remove ${cat}`}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Delete Test Paper Confirmation Modal */}
      {deletingPaper && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!isDeletingPaper) setDeletingPaper(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  Delete Test Paper?
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                  Are you sure you want to permanently delete{" "}
                  <strong className="text-[#0B1C39]">
                    {deletingPaper.title}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isDeletingPaper}
                onClick={() => setDeletingPaper(null)}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39] disabled:opacity-60 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingPaper}
                onClick={() => void handleConfirmDeletePaper()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60 transition-colors"
              >
                {isDeletingPaper ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>{isDeletingPaper ? "Deleting..." : "Delete Test Paper"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[60] max-w-sm rounded-2xl border px-4 py-3 shadow-lg flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Test Series Modal (Fixed Header & Footer + Clean Scrollbar) */}
      {editingSeries && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setEditingSeries(null)}
        >
          <form
            onSubmit={handleSaveSeries}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="shrink-0 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  {testSeries.some((s) => s.id === editingSeries.id)
                    ? "Edit Test Series Bundle"
                    : "Create Test Series Bundle"}
                </h3>
                <p className="text-xs text-[#5C6B7F]">
                  Group test papers together at a bundled price.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSeries(null)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain clean-scrollbar p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Bundle Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., JEE Main + BITSAT Complete Mock Bundle"
                  value={editingSeries.title}
                  onChange={(e) =>
                    setEditingSeries({ ...editingSeries, title: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Stream
                  </label>
                  <select
                    value={editingSeries.category}
                    onChange={(e) =>
                      setEditingSeries({
                        ...editingSeries,
                        category: e.target.value as "Engineering" | "Medical",
                      })
                    }
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Medical">Medical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Original Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingSeries.originalPrice}
                    onChange={(e) =>
                      setEditingSeries({
                        ...editingSeries,
                        originalPrice: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Bundle Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingSeries.discountedPrice}
                    onChange={(e) =>
                      setEditingSeries({
                        ...editingSeries,
                        discountedPrice: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe what exams and tests this series includes..."
                  value={editingSeries.description}
                  onChange={(e) =>
                    setEditingSeries({
                      ...editingSeries,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#5C6B7F]">
                    Select Test Papers ({editingSeries.testPaperIds.length}{" "}
                    selected • Individual Value: ₹
                    {seriesSelectedPapersValue.toLocaleString("en-IN")})
                  </span>
                  <input
                    type="text"
                    value={seriesPaperSearch}
                    onChange={(e) => setSeriesPaperSearch(e.target.value)}
                    placeholder="Filter papers..."
                    className="rounded-full bg-[#F3F6FA] border border-slate-200 px-3 py-1 text-xs focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>
                <div className="max-h-48 overflow-y-auto clean-scrollbar border border-slate-200 rounded-xl p-3 space-y-1.5 bg-[#FAFCFF]">
                  {filteredSeriesModalPapers.length === 0 ? (
                    <p className="text-xs text-[#5C6B7F] py-3 text-center">
                      No matching test papers available.
                    </p>
                  ) : (
                    filteredSeriesModalPapers.map((tp) => (
                      <label
                        key={tp.id}
                        className="flex items-center justify-between gap-2 text-xs cursor-pointer rounded-lg px-2 py-1.5 hover:bg-white"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={editingSeries.testPaperIds.includes(tp.id)}
                            onChange={() => toggleSeriesPaper(tp.id)}
                            className="accent-[#0D5EF4] shrink-0"
                          />
                          <span className="font-semibold text-[#0B1C39] truncate">
                            {tp.title}
                          </span>
                        </span>
                        <span className="text-[11px] font-bold text-[#5C6B7F] shrink-0">
                          {tp.isFree ? "Free" : `₹${tp.price}`}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingSeries.isPublished}
                  onChange={(e) =>
                    setEditingSeries({
                      ...editingSeries,
                      isPublished: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#0D5EF4]"
                />
                <span>Published on Public Website</span>
              </label>
            </div>

            <div className="shrink-0 px-6 py-3.5 bg-[#FAFCFF] border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSeries(null)}
                className="px-5 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#0B1C39]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold"
              >
                Save Series
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
