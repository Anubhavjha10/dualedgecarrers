"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileCheck2,
  FileQuestion,
  FolderPlus,
  HelpCircle,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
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
import AutoTopUpJeeModal from "@/components/admin/AutoTopUpJeeModal";
import { usePlatform } from "@/lib/context/PlatformContext";
import type {
  TestPaper,
  TestQuestion,
  TestSeriesBundle,
} from "@/lib/types/platform";

export type TestsStudioTab = "papers" | "series" | "questions" | "categories";

const STUDIO_POLL_INTERVAL_MS = 12_000;
const FOCUS_REVALIDATE_THROTTLE_MS = 4_000;
const SHOW_JEE_TOP_UP_TOOL = false;
const PAGE_SIZE_OPTIONS = [25, 50, 75] as const;
type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];

function buildPageNumbers(
  current: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

function PaginationBar({
  totalItems,
  currentPage,
  pageSize,
  itemLabel,
  onPageChange,
  onPageSizeChange,
}: {
  totalItems: number;
  currentPage: number;
  pageSize: PageSizeOption;
  itemLabel: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: PageSizeOption) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);
  const pageTokens = buildPageNumbers(safePage, totalPages);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C6B7F]">
        <span>
          Showing{" "}
          <strong className="text-[#0B1C39]">
            {startIdx}–{endIdx}
          </strong>{" "}
          of <strong className="text-[#0B1C39]">{totalItems}</strong>{" "}
          {itemLabel}
        </span>

        <label className="inline-flex items-center gap-1.5 font-semibold text-[#5C6B7F]">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) =>
              onPageSizeChange(Number(e.target.value) as PageSizeOption)
            }
            className="rounded-lg bg-[#F3F6FA] border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
          >
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EFF7FF] hover:text-[#0D5EF4] disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-[#0B1C39] text-xs font-bold text-[#0B1C39] transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        {pageTokens.map((tok, idx) =>
          tok === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-xs font-bold text-slate-400 select-none"
            >
              …
            </span>
          ) : (
            <button
              key={tok}
              type="button"
              onClick={() => onPageChange(tok)}
              className={`min-w-8 h-8 px-2.5 rounded-lg text-xs font-bold transition-colors ${
                tok === safePage
                  ? "bg-[#0D5EF4] text-white"
                  : "border border-slate-200 bg-white text-[#0B1C39] hover:bg-[#EFF7FF] hover:text-[#0D5EF4]"
              }`}
            >
              {tok}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#EFF7FF] hover:text-[#0D5EF4] disabled:opacity-45 disabled:hover:bg-white disabled:hover:text-[#0B1C39] text-xs font-bold text-[#0B1C39] transition-colors"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

interface TabLoadState {
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

const SECTION_LOADING_LABELS: Record<TestsStudioTab, string> = {
  papers: "Loading Tests...",
  series: "Loading Series Bundles...",
  questions: "Loading Question Library...",
  categories: "Loading Exam Categories...",
};

function SectionLoadingCard({
  tab,
  subtitle,
}: {
  tab: TestsStudioTab;
  subtitle: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 shadow-sm space-y-6"
    >
      <div className="flex flex-col items-center text-center space-y-2.5">
        <div className="w-11 h-11 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <h3 className="text-sm sm:text-base font-bold text-[#0B1C39]">
          {SECTION_LOADING_LABELS[tab]}
        </h3>
        <p className="text-xs text-[#5C6B7F] max-w-md">{subtitle}</p>
      </div>

      <div className="space-y-2.5 max-w-3xl mx-auto" aria-hidden="true">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="h-12 rounded-xl bg-[#F3F6FA] animate-pulse border border-slate-100"
          />
        ))}
      </div>
    </div>
  );
}

function SectionErrorCard({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-sm space-y-3">
      <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h3 className="text-sm sm:text-base font-bold text-[#0B1C39]">
        Unable to Load Section Data
      </h3>
      <p className="text-xs sm:text-sm text-[#5C6B7F] max-w-md mx-auto">
        {message}
      </p>
      <button
        type="button"
        disabled={retrying}
        onClick={onRetry}
        className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-55 text-white text-xs font-bold px-5 py-2.5 rounded-full transition-colors"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${retrying ? "animate-spin" : ""}`} />
        <span>{retrying ? "Retrying..." : "Retry"}</span>
      </button>
    </div>
  );
}

export default function AdminTestsStudio({
  initialTab = "papers",
}: {
  initialTab?: TestsStudioTab;
}) {
  const router = useRouter();
  const {
    currentUser,
    authHydrated,
    testPapers,
    testCategories,
    addTestCategory,
    deleteTestCategory,
    upsertTestPaper,
    deleteTestPaperAsync,
    questions,
    upsertQuestionAsync,
    deleteQuestion,
    bulkImportQuestionsWithSummaryAsync,
    refreshTestsStudioSectionAsync,
    testSeries,
    upsertTestSeriesAsync,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<TestsStudioTab>(initialTab);
  const activeTabRef = useRef<TestsStudioTab>(initialTab);
  activeTabRef.current = activeTab;

  // Per-section loading / error / sync tracking
  const [sectionStatus, setSectionStatus] = useState<
    Record<TestsStudioTab, TabLoadState>
  >({
    papers: { loaded: false, loading: true, error: null },
    series: { loaded: false, loading: true, error: null },
    questions: { loaded: false, loading: true, error: null },
    categories: { loaded: false, loading: true, error: null },
  });
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [syncNotice, setSyncNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [navigatingPaperId, setNavigatingPaperId] = useState<string | null>(
    null
  );

  const mountedRef = useRef(true);
  const inFlightScopesRef = useRef<Record<string, boolean>>({});
  const lastSyncMsRef = useRef(0);
  const scopeSeqRef = useRef<Record<string, number>>({});

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const syncSection = useCallback(
    async (
      targetScope: TestsStudioTab | "all",
      mode: "initial" | "manual" | "poll" | "retry"
    ) => {
      if (!authHydrated || currentUser?.role !== "admin") return;
      if (inFlightScopesRef.current[targetScope]) return;
      if (mode === "poll" && targetScope !== "all" && inFlightScopesRef.current.all) {
        return;
      }

      inFlightScopesRef.current[targetScope] = true;
      const seq = (scopeSeqRef.current[targetScope] ?? 0) + 1;
      scopeSeqRef.current[targetScope] = seq;

      if (mode === "manual") {
        setManualRefreshing(true);
        setSyncNotice(null);
      } else if (mode === "initial" || mode === "retry") {
        const tab = targetScope === "all" ? activeTabRef.current : targetScope;
        setSectionStatus((prev) => ({
          ...prev,
          [tab]: { ...prev[tab], loading: true, error: null },
        }));
      }

      try {
        await refreshTestsStudioSectionAsync(targetScope);
        if (!mountedRef.current || seq !== scopeSeqRef.current[targetScope]) return;

        const nowMs = Date.now();
        lastSyncMsRef.current = nowMs;
        const timeStr = new Date(nowMs).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        setLastSyncedAt(timeStr);

        if (targetScope === "all") {
          setSectionStatus({
            papers: { loaded: true, loading: false, error: null },
            series: { loaded: true, loading: false, error: null },
            questions: { loaded: true, loading: false, error: null },
            categories: { loaded: true, loading: false, error: null },
          });
        } else {
          setSectionStatus((prev) => ({
            ...prev,
            [targetScope]: { loaded: true, loading: false, error: null },
          }));
        }

        if (mode === "manual") {
          setSyncNotice({
            type: "success",
            text: `Synced latest Test Papers, Series Bundles, and Question Library (${timeStr}).`,
          });
        } else if (mode === "retry") {
          setSyncNotice(null);
        }
      } catch (err) {
        if (!mountedRef.current || seq !== scopeSeqRef.current[targetScope]) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Unable to fetch the latest Test & Series data from server.";

        if (targetScope !== "all") {
          setSectionStatus((prev) => ({
            ...prev,
            [targetScope]: {
              ...prev[targetScope],
              loading: false,
              error: msg,
            },
          }));
        }
        if (mode === "manual" || mode === "poll") {
          setSyncNotice({
            type: "error",
            text: msg,
          });
        }
      } finally {
        inFlightScopesRef.current[targetScope] = false;
        if (mode === "manual" && mountedRef.current) {
          setManualRefreshing(false);
        }
      }
    },
    [authHydrated, currentUser?.role, refreshTestsStudioSectionAsync]
  );

  // Trigger initial section load whenever Studio opens or admin switches to an unloaded tab
  useEffect(() => {
    if (!authHydrated) return;
    if (currentUser?.role !== "admin") {
      setSectionStatus((prev) => ({
        ...prev,
        [activeTab]: { ...prev[activeTab], loading: false, loaded: true },
      }));
      return;
    }
    if (!sectionStatus[activeTab].loaded && !sectionStatus[activeTab].error) {
      void syncSection(activeTab, "initial");
    }
  }, [authHydrated, currentUser?.role, activeTab, sectionStatus, syncSection]);

  // Auto-poll active tab every 12s & revalidate immediately on tab visibility/focus
  useEffect(() => {
    if (!authHydrated || currentUser?.role !== "admin") return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncSection(activeTabRef.current, "poll");
      }
    }, STUDIO_POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastSyncMsRef.current < FOCUS_REVALIDATE_THROTTLE_MS) {
        return;
      }
      void syncSection(activeTabRef.current, "poll");
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [authHydrated, currentUser?.role, syncSection]);

  const handleManualRefresh = () => {
    if (manualRefreshing || inFlightScopesRef.current.all) return;
    void syncSection("all", "manual");
  };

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
  const [showJeeTopUpModal, setShowJeeTopUpModal] = useState(false);
  const [papersPage, setPapersPage] = useState(1);
  const [papersPageSize, setPapersPageSize] = useState<PageSizeOption>(25);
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
  const [questionsPage, setQuestionsPage] = useState(1);
  const [questionsPageSize, setQuestionsPageSize] = useState<PageSizeOption>(25);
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
  const [savingSeries, setSavingSeries] = useState(false);
  const [seriesModalError, setSeriesModalError] = useState("");

  // Exam Categories state
  const [catGroup, setCatGroup] = useState<"Engineering" | "Medical" | "Other">(
    "Engineering"
  );
  const [catName, setCatName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);
  const [deletingCategoryKey, setDeletingCategoryKey] = useState<string | null>(
    null
  );
  const [deletingCategory, setDeletingCategory] = useState<{
    grp: "Engineering" | "Medical" | "Other";
    cat: string;
  } | null>(null);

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

  useEffect(() => {
    setPapersPage(1);
  }, [paperStream, paperPricing, paperStatus, paperSearch, papersPageSize]);

  useEffect(() => {
    setQuestionsPage(1);
  }, [qSubject, qDifficulty, qSearch, questionsPageSize]);

  const papersTotalPages = Math.max(
    1,
    Math.ceil(filteredPapers.length / papersPageSize)
  );
  const safePapersPage = Math.min(papersPage, papersTotalPages);
  const paginatedPapers = useMemo(
    () =>
      filteredPapers.slice(
        (safePapersPage - 1) * papersPageSize,
        safePapersPage * papersPageSize
      ),
    [filteredPapers, safePapersPage, papersPageSize]
  );

  const questionsTotalPages = Math.max(
    1,
    Math.ceil(filteredQuestions.length / questionsPageSize)
  );
  const safeQuestionsPage = Math.min(questionsPage, questionsTotalPages);
  const paginatedQuestions = useMemo(
    () =>
      filteredQuestions.slice(
        (safeQuestionsPage - 1) * questionsPageSize,
        safeQuestionsPage * questionsPageSize
      ),
    [filteredQuestions, safeQuestionsPage, questionsPageSize]
  );

  const openSeriesModal = (bundle?: TestSeriesBundle) => {
    setSeriesPaperSearch("");
    setSeriesModalError("");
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

  const handleSaveSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeries || !editingSeries.title.trim() || savingSeries) return;
    setSeriesModalError("");
    setSavingSeries(true);
    try {
      await upsertTestSeriesAsync(editingSeries);
      setEditingSeries(null);
    } catch (err) {
      setSeriesModalError(
        err instanceof Error
          ? err.message
          : "Unable to save test series bundle right now."
      );
    } finally {
      setSavingSeries(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed || savingCategory) return;
    setSavingCategory(true);
    try {
      await addTestCategory(catGroup, trimmed);
      setCatName("");
      setToast({
        type: "success",
        message: `Added "${trimmed}" under ${catGroup} categories.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to save category to backend.",
      });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deletingCategory) return;
    const { grp, cat } = deletingCategory;
    const key = `${grp}::${cat}`;
    setDeletingCategoryKey(key);
    try {
      await deleteTestCategory(grp, cat);
      setToast({
        type: "success",
        message: `Removed "${cat}" from ${grp} categories.`,
      });
      setDeletingCategory(null);
    } catch (err) {
      setToast({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : `Failed to remove "${cat}" from backend.`,
      });
    } finally {
      setDeletingCategoryKey(null);
    }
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

          <div className="flex flex-wrap items-center gap-2">
            {lastSyncedAt && (
              <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6B7F] px-2.5 py-1 rounded-lg bg-[#FAFCFF] border border-slate-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Synced {lastSyncedAt}</span>
              </span>
            )}
            <button
              type="button"
              disabled={manualRefreshing || sectionStatus[activeTab].loading}
              onClick={handleManualRefresh}
              title="Refresh latest Test Papers, Series Bundles, and Question Library"
              className="inline-flex items-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 disabled:opacity-55 text-[#0D5EF4] text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${manualRefreshing ? "animate-spin" : ""}`}
              />
              <span>{manualRefreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
            {SHOW_JEE_TOP_UP_TOOL && activeTab === "papers" && (
              <button
                type="button"
                onClick={() => setShowJeeTopUpModal(true)}
                title="Dry-run preview & safe rebalance/top-up for Engineering / JEE Main papers to 25 Qs/Subject"
                className="inline-flex items-center gap-1.5 bg-white hover:bg-[#EFF7FF] border border-slate-200 hover:border-[#0D5EF4]/45 text-[#0B1C39] hover:text-[#0D5EF4] text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#0D5EF4]" />
                <span>Auto Top-Up / Rebalance JEE Papers (25 Qs/Subject)</span>
              </button>
            )}
            <Link
              href="/admin/tests/new"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Test Paper</span>
            </Link>
          </div>
        </div>

        {/* Manual Refresh / Live Sync Feedback Banner */}
        {syncNotice && (
          <div
            className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              syncNotice.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2">
              {syncNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{syncNotice.text}</span>
            </div>
            <div className="flex items-center gap-2">
              {syncNotice.type === "error" && (
                <button
                  type="button"
                  onClick={() => void syncSection(activeTab, "retry")}
                  className="px-3 py-1 rounded-full bg-white border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100"
                >
                  Retry
                </button>
              )}
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                aria-label="Dismiss sync notice"
                className="p-1 opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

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

            {!authHydrated ||
            (sectionStatus.papers.loading && !sectionStatus.papers.loaded) ? (
              <SectionLoadingCard
                tab="papers"
                subtitle="Fetching published and draft test papers..."
              />
            ) : sectionStatus.papers.error && !sectionStatus.papers.loaded ? (
              <SectionErrorCard
                message={sectionStatus.papers.error}
                retrying={sectionStatus.papers.loading}
                onRetry={() => void syncSection("papers", "retry")}
              />
            ) : filteredPapers.length === 0 ? (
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
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                        <tr>
                          <th className="py-3.5 px-4 w-16 text-center whitespace-nowrap">
                            Sr. No.
                          </th>
                          <th className="py-3.5 px-5">Test Title</th>
                          <th className="py-3.5 px-5">Category &amp; Sub-Category</th>
                          <th className="py-3.5 px-5">Questions &amp; Marks</th>
                          <th className="py-3.5 px-5">Pricing</th>
                          <th className="py-3.5 px-5">Visibility</th>
                          <th className="py-3.5 px-5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedPapers.map((t, idx) => {
                          const srNo =
                            (safePapersPage - 1) * papersPageSize + idx + 1;
                          const builderHref = `/admin/tests/${encodeURIComponent(t.id)}`;
                          const isNavigating = navigatingPaperId === t.id;
                          return (
                            <tr
                              key={t.id}
                              onClick={() => {
                                if (navigatingPaperId) return;
                                setNavigatingPaperId(t.id);
                                router.push(builderHref);
                              }}
                              className={`cursor-pointer hover:bg-[#FAFCFF] transition-colors align-middle ${
                                isNavigating ? "opacity-60 pointer-events-none" : ""
                              }`}
                            >
                              <td className="py-4 px-4 text-center font-bold text-xs text-[#5C6B7F] tabular-nums whitespace-nowrap">
                                {srNo}
                              </td>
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

                <PaginationBar
                  totalItems={filteredPapers.length}
                  currentPage={safePapersPage}
                  pageSize={papersPageSize}
                  itemLabel="tests"
                  onPageChange={setPapersPage}
                  onPageSizeChange={(size) => {
                    setPapersPageSize(size);
                    setPapersPage(1);
                  }}
                />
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

            {!authHydrated ||
            (sectionStatus.series.loading && !sectionStatus.series.loaded) ? (
              <SectionLoadingCard
                tab="series"
                subtitle="Fetching test series bundles and bundled test papers..."
              />
            ) : sectionStatus.series.error && !sectionStatus.series.loaded ? (
              <SectionErrorCard
                message={sectionStatus.series.error}
                retrying={sectionStatus.series.loading}
                onRetry={() => void syncSection("series", "retry")}
              />
            ) : testSeries.length === 0 ? (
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
                              void upsertTestSeriesAsync({
                                ...b,
                                isPublished: !b.isPublished,
                              }).catch((err) => {
                                setSyncNotice({
                                  type: "error",
                                  text:
                                    err instanceof Error
                                      ? err.message
                                      : "Unable to update test series status.",
                                });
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
                  const summary =
                    await bulkImportQuestionsWithSummaryAsync(parsed);
                  setLibraryNotice(
                    `CSV Import Complete — Total: ${summary.totalRows} • Added: ${summary.addedCount} • Skipped Duplicates: ${summary.skippedCount}.`
                  );
                  return summary;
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

            {!authHydrated ||
            (sectionStatus.questions.loading &&
              !sectionStatus.questions.loaded) ? (
              <SectionLoadingCard
                tab="questions"
                subtitle="Fetching Question Library records, topics, and difficulty metadata..."
              />
            ) : sectionStatus.questions.error &&
              !sectionStatus.questions.loaded ? (
              <SectionErrorCard
                message={sectionStatus.questions.error}
                retrying={sectionStatus.questions.loading}
                onRetry={() => void syncSection("questions", "retry")}
              />
            ) : filteredQuestions.length === 0 ? (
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
              <div className="space-y-4">
                <div className="space-y-3">
                  {paginatedQuestions.map((q, idx) => {
                    const srNo =
                      (safeQuestionsPage - 1) * questionsPageSize + idx + 1;
                    return (
                  <div
                    key={q.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="bg-[#0D5EF4] text-white px-2.5 py-0.5 rounded-full tabular-nums">
                          Sr. No. {srNo}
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
                    );
                  })}
                </div>

                <PaginationBar
                  totalItems={filteredQuestions.length}
                  currentPage={safeQuestionsPage}
                  pageSize={questionsPageSize}
                  itemLabel="questions"
                  onPageChange={setQuestionsPage}
                  onPageSizeChange={(size) => {
                    setQuestionsPageSize(size);
                    setQuestionsPage(1);
                  }}
                />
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
                disabled={savingCategory || !catName.trim()}
                className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full disabled:opacity-60"
              >
                {savingCategory ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FolderPlus className="w-4 h-4" />
                )}
                <span>{savingCategory ? "Saving..." : "Add Sub-Category"}</span>
              </button>
            </form>

            {!authHydrated ||
            (sectionStatus.categories.loading &&
              !sectionStatus.categories.loaded) ? (
              <SectionLoadingCard
                tab="categories"
                subtitle="Fetching Engineering, Medical, and Other exam sub-categories..."
              />
            ) : sectionStatus.categories.error &&
              !sectionStatus.categories.loaded ? (
              <SectionErrorCard
                message={sectionStatus.categories.error}
                retrying={sectionStatus.categories.loading}
                onRetry={() => void syncSection("categories", "retry")}
              />
            ) : (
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
                                disabled={deletingCategoryKey === `${grp}::${cat}`}
                                onClick={() => setDeletingCategory({ grp, cat })}
                                title={`Remove ${cat}`}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0 transition-colors disabled:opacity-50"
                              >
                                {deletingCategoryKey === `${grp}::${cat}` ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Category Confirmation Modal */}
      {deletingCategory && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!deletingCategoryKey) setDeletingCategory(null);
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
                  Delete Category?
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                  Are you sure you want to delete{" "}
                  <strong className="text-[#0B1C39]">
                    {deletingCategory.cat}
                  </strong>{" "}
                  from{" "}
                  <strong className="text-[#0B1C39]">
                    {deletingCategory.grp}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={Boolean(deletingCategoryKey)}
                onClick={() => setDeletingCategory(null)}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs sm:text-sm font-bold text-[#0B1C39] disabled:opacity-60 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingCategoryKey)}
                onClick={() => void handleConfirmDeleteCategory()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60 transition-colors"
              >
                {deletingCategoryKey ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>
                  {deletingCategoryKey ? "Deleting..." : "Delete Category"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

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

              {seriesModalError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {seriesModalError}
                </div>
              )}
            </div>

            <div className="shrink-0 px-6 py-3.5 bg-[#FAFCFF] border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                disabled={savingSeries}
                onClick={() => setEditingSeries(null)}
                className="px-5 py-2 rounded-full bg-white border border-slate-200 disabled:opacity-50 text-xs font-bold text-[#0B1C39]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSeries}
                className="inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-55 text-white text-xs font-bold"
              >
                {savingSeries && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{savingSeries ? "Saving..." : "Save Series"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {SHOW_JEE_TOP_UP_TOOL && (
        <AutoTopUpJeeModal
          open={showJeeTopUpModal}
          onClose={() => setShowJeeTopUpModal(false)}
        />
      )}
    </AdminShell>
  );
}
