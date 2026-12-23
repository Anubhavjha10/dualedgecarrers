"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import FixTestMarksModal from "@/components/admin/FixTestMarksModal";
import {
  createTestPaperApi,
  createTestSeriesApi,
  getQuestionsApi,
  getTestPapersApi,
  mapBackendQuestionToFrontend,
  mapBackendTestPaperToFrontend,
  updateQuestionApi,
} from "@/lib/services/platform-api";
import {
  buildFullCourseBundlePlan,
  NEET_BIOLOGY_QUOTA,
  NEET_CHEMISTRY_QUOTA,
  NEET_PHYSICS_QUOTA,
  type BundleExamTrack,
} from "@/lib/utils/full-test-bundle-generator";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";

interface BundleExecutionReport {
  trackLabel: string;
  createdFromPapers: number;
  createdFromLibrary: number;
  normalizedQuestionsCount: number;
  skippedDuplicateCount: number;
  failedItems: Array<{ title: string; error: string }>;
  createdTitles: string[];
  bundleCreatedTitle?: string;
}

export default function AdminFullTestBundlePage() {
  const { authHydrated, currentUser, refreshTestsStudioSectionAsync } =
    usePlatform();

  const [allPapers, setAllPapers] = useState<TestPaper[]>([]);
  const [libraryQuestions, setLibraryQuestions] = useState<TestQuestion[]>([]);
  const [loadingPools, setLoadingPools] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTrack, setActiveTrack] = useState<BundleExamTrack>("JEE_MAIN");
  const [neetDesiredInput, setNeetDesiredInput] = useState<string>("");
  const [neetDesiredTouched, setNeetDesiredTouched] = useState(false);
  const [groupInTestSeries, setGroupInTestSeries] = useState(false);
  const [showFixMarksModal, setShowFixMarksModal] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
    currentTitle: string;
  } | null>(null);
  const [report, setReport] = useState<BundleExecutionReport | null>(null);

  const loadPools = useCallback(async () => {
    if (!authHydrated || currentUser?.role !== "admin") return;
    setLoadingPools(true);
    setLoadError(null);
    try {
      const [rawPapers, rawQuestions] = await Promise.all([
        getTestPapersApi(true),
        getQuestionsApi(),
      ]);
      setAllPapers(rawPapers.map(mapBackendTestPaperToFrontend));
      setLibraryQuestions(rawQuestions.map(mapBackendQuestionToFrontend));
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Unable to load test papers and Question Library from server."
      );
    } finally {
      setLoadingPools(false);
    }
  }, [authHydrated, currentUser?.role]);

  useEffect(() => {
    void loadPools();
  }, [loadPools]);

  const questionById = useMemo(
    () => new Map(libraryQuestions.map((q) => [q.id, q])),
    [libraryQuestions]
  );

  const jeePlan = useMemo(
    () =>
      buildFullCourseBundlePlan({
        track: "JEE_MAIN",
        allPapers,
        libraryQuestions,
      }),
    [allPapers, libraryQuestions]
  );

  const neetBaselinePlan = useMemo(
    () =>
      buildFullCourseBundlePlan({
        track: "NEET",
        allPapers,
        libraryQuestions,
      }),
    [allPapers, libraryQuestions]
  );

  useEffect(() => {
    if (!loadingPools && !neetDesiredTouched) {
      setNeetDesiredInput(String(neetBaselinePlan.detectedBundles));
    }
  }, [loadingPools, neetBaselinePlan.detectedBundles, neetDesiredTouched]);

  const parsedNeetDesired = useMemo(() => {
    if (!neetDesiredTouched || neetDesiredInput.trim() === "") {
      return neetBaselinePlan.detectedBundles;
    }
    const n = Number.parseInt(neetDesiredInput, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [neetDesiredTouched, neetDesiredInput, neetBaselinePlan.detectedBundles]);

  const neetPlan = useMemo(
    () =>
      buildFullCourseBundlePlan({
        track: "NEET",
        allPapers,
        libraryQuestions,
        totalDesiredNeetTests: parsedNeetDesired,
      }),
    [allPapers, libraryQuestions, parsedNeetDesired]
  );

  const activePlan = activeTrack === "JEE_MAIN" ? jeePlan : neetPlan;

  const handleConfirmAndGenerate = async () => {
    if (generating || loadingPools) return;
    const plan = activePlan;
    const toCreate = plan.plannedTests.filter((t) => !t.isDuplicate);
    if (toCreate.length === 0) return;

    setGenerating(true);
    setReport(null);

    let createdFromPapers = 0;
    let createdFromLibrary = 0;
    let normalizedQuestionsCount = 0;
    const normalizedQuestionIds = new Set<string>();
    const createdIds: string[] = [];
    const createdTitles: string[] = [];
    const failedItems: Array<{ title: string; error: string }> = [];

    for (let i = 0; i < toCreate.length; i++) {
      const spec = toCreate[i];
      setProgress({
        current: i + 1,
        total: toCreate.length,
        currentTitle: spec.title,
      });

      // Enforce marks: 4 and negativeMarks: 1 on all questions attached to this new bundle
      for (const qid of spec.questionIds) {
        if (normalizedQuestionIds.has(qid)) continue;
        const q = questionById.get(qid);
        if (q && (q.marks !== 4 || q.negativeMarks !== 1)) {
          try {
            await updateQuestionApi(q.id, {
              ...q,
              marks: 4,
              negativeMarks: 1,
            });
            normalizedQuestionIds.add(qid);
            normalizedQuestionsCount += 1;
          } catch (err) {
            failedItems.push({
              title: `${spec.title} (Question ${q.id} +4/-1)`,
              error:
                err instanceof Error
                  ? err.message
                  : "Failed to enforce +4/-1 marks on attached question.",
            });
          }
        } else {
          normalizedQuestionIds.add(qid);
        }
      }

      try {
        const saved = await createTestPaperApi({
          id: `full-bundle-${Date.now()}-${spec.index}`,
          slug: spec.slug,
          title: spec.title,
          mainCategory: spec.mainCategory,
          examCategory: spec.examCategory,
          examYear: String(new Date().getFullYear()),
          subject: spec.subjectLabel,
          totalQuestions: spec.totalQuestions,
          maxMarks: spec.totalMarks,
          durationMinutes: spec.durationMinutes,
          difficulty: "Moderate",
          price: spec.price,
          isFree: false,
          isPublished: true,
          isFeatured: false,
          isArchived: false,
          instructions: [
            "Each question carries +4 marks for a correct answer and -1 mark for an incorrect answer.",
            "Unanswered questions carry 0 marks.",
            `Full Course Bundle paper covering ${spec.subjectLabel}.`,
          ],
          questionIds: spec.questionIds,
        });
        if (spec.sourceType === "QUESTION_LIBRARY") {
          createdFromLibrary += 1;
        } else {
          createdFromPapers += 1;
        }
        createdIds.push(saved.id);
        createdTitles.push(spec.title);
      } catch (err) {
        failedItems.push({
          title: spec.title,
          error:
            err instanceof Error
              ? err.message
              : "Unexpected error creating full course test.",
        });
      }
    }

    let bundleCreatedTitle: string | undefined;
    if (groupInTestSeries && createdIds.length > 0) {
      const seriesTitle =
        plan.track === "JEE_MAIN"
          ? `JEE Main Full Course Bundle (${createdIds.length} Tests)`
          : `NEET Full Course Bundle (${createdIds.length} Tests)`;
      try {
        await createTestSeriesApi({
          id: `series-${Date.now()}`,
          title: seriesTitle,
          category: plan.track === "JEE_MAIN" ? "Engineering" : "Medical",
          description: `Combined Full Course Tests covering ${plan.track === "JEE_MAIN" ? "Physics, Chemistry, and Mathematics" : "Physics, Chemistry, Botany, and Zoology"}.`,
          testPaperIds: createdIds,
          originalPrice: createdIds.length * 59,
          discountedPrice: Math.round(createdIds.length * 59 * 0.8),
          isPublished: true,
        });
        bundleCreatedTitle = seriesTitle;
      } catch (err) {
        failedItems.push({
          title: seriesTitle,
          error:
            err instanceof Error
              ? err.message
              : "Created tests succeeded, but grouping into Test Series failed.",
        });
      }
    }

    setProgress(null);
    setReport({
      trackLabel: plan.trackLabel,
      createdFromPapers,
      createdFromLibrary,
      normalizedQuestionsCount,
      skippedDuplicateCount: plan.duplicateCount,
      failedItems,
      createdTitles,
      bundleCreatedTitle,
    });

    await Promise.allSettled([
      loadPools(),
      refreshTestsStudioSectionAsync("all"),
    ]);
    setGenerating(false);
  };

  return (
    <AdminShell
      title="Full Test Bundle Automation"
      subtitle="Combine single-subject papers into strict JEE Main (75 Qs · 300 Marks) & NEET (180 Qs · 720 Marks) Full Course Tests, or normalize existing marks."
    >
      <div className="space-y-6">
        {/* Top Utility Bar with One-Click Marks Fix */}
        <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#5C6B7F]">
            <p className="font-bold text-[#0B1C39] text-sm">
              Marks Normalization Guard (+4 / -1)
            </p>
            <p>
              Fix any JEE Main (e.g. 302 → 300 Marks) or NEET papers where
              individual questions deviate from +4 / -1.
            </p>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={() => setShowFixMarksModal(true)}
            className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 border border-blue-200 text-[#0D5EF4] text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Fix Test Marks (+4 / -1)</span>
          </button>
        </div>

        {/* Two Track Action Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* JEE Main Card */}
          <div
            className={`rounded-2xl border p-6 transition-all bg-white flex flex-col justify-between ${
              activeTrack === "JEE_MAIN"
                ? "border-[#0D5EF4] ring-2 ring-[#0D5EF4]/15 shadow-sm"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
                      Engineering · JEE Main
                    </span>
                    <h2 className="text-lg font-bold text-[#0B1C39]">
                      Generate JEE Full Course Tests
                    </h2>
                  </div>
                </div>
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#EFF7FF] text-[#0D5EF4]">
                  ₹59 / Test
                </span>
              </div>

              <p className="mt-3 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                Pairs 1 unique 25-Q Physics + 1 unique 25-Q Chemistry + 1 unique
                25-Q Mathematics paper into{" "}
                <strong>75 Qs · 300 Marks</strong> (100 + 100 + 100, +4 / -1).
              </p>

              <div className="mt-4 rounded-xl bg-[#F7FAFE] border border-slate-200/80 px-4 py-3 text-xs font-semibold text-[#0B1C39] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Physics: {jeePlan.pools[0]?.count ?? 0} | Chemistry:{" "}
                  {jeePlan.pools[1]?.count ?? 0} | Maths:{" "}
                  {jeePlan.pools[2]?.count ?? 0}
                </span>
                <span className="text-[#0D5EF4] font-bold">
                  Can create {jeePlan.creatableCount} new ({jeePlan.maxBundles}{" "}
                  max)
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={generating}
              onClick={() => {
                setActiveTrack("JEE_MAIN");
                setReport(null);
              }}
              className={`mt-5 w-full inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl transition-colors ${
                activeTrack === "JEE_MAIN"
                  ? "bg-[#0D5EF4] text-white"
                  : "bg-[#EFF7FF] text-[#0D5EF4] hover:bg-blue-100"
              }`}
            >
              <span>Preview JEE Full Course Tests</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* NEET Card (45 / 45 / 90 = 180 Qs • 720 Marks) */}
          <div
            className={`rounded-2xl border p-6 transition-all bg-white flex flex-col justify-between ${
              activeTrack === "NEET"
                ? "border-[#0D5EF4] ring-2 ring-[#0D5EF4]/15 shadow-sm"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4]">
                      Medical · NEET
                    </span>
                    <h2 className="text-lg font-bold text-[#0B1C39]">
                      Generate NEET Full Course Tests
                    </h2>
                  </div>
                </div>
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#EFF7FF] text-[#0D5EF4]">
                  ₹59 / Test
                </span>
              </div>

              <p className="mt-3 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                Strictly enforces{" "}
                <strong>
                  {NEET_PHYSICS_QUOTA} Physics + {NEET_CHEMISTRY_QUOTA}{" "}
                  Chemistry + {NEET_BIOLOGY_QUOTA} Biology = 180 Qs · 720 Marks
                </strong>{" "}
                (+4 / -1), trimming excess or topping up shortages from the
                Question Library.
              </p>

              <div className="mt-4 rounded-xl bg-[#F7FAFE] border border-slate-200/80 px-4 py-3 text-xs font-semibold text-[#0B1C39] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Detected Paper Bundles: {neetBaselinePlan.detectedBundles}{" "}
                  (Physics: {neetBaselinePlan.pools[0]?.count ?? 0} | Chemistry:{" "}
                  {neetBaselinePlan.pools[1]?.count ?? 0} | Biology:{" "}
                  {neetBaselinePlan.pools[2]?.count ?? 0})
                </span>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="total-neet-tests-input"
                    className="text-xs font-bold text-[#0B1C39]"
                  >
                    Total NEET Tests Needed
                  </label>
                  <input
                    id="total-neet-tests-input"
                    type="number"
                    min={0}
                    max={100}
                    disabled={generating}
                    value={neetDesiredInput}
                    onChange={(e) => {
                      setNeetDesiredTouched(true);
                      setNeetDesiredInput(e.target.value);
                      setActiveTrack("NEET");
                      setReport(null);
                    }}
                    className="w-28 rounded-lg bg-[#F3F6FA] border border-slate-200 px-3 py-1.5 text-sm font-bold text-[#0B1C39] text-center focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-[#5C6B7F]">
                  {neetBaselinePlan.detectedBundles} bundle
                  {neetBaselinePlan.detectedBundles === 1 ? "" : "s"} can be
                  built from existing papers. Enter{" "}
                  {neetBaselinePlan.detectedBundles > 0
                    ? `${neetBaselinePlan.detectedBundles + 9}`
                    : "e.g. 15"}{" "}
                  to auto-generate{" "}
                  {neetBaselinePlan.detectedBundles > 0 ? "9" : "15"} more from
                  the Question Library.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={generating}
              onClick={() => {
                setActiveTrack("NEET");
                setReport(null);
              }}
              className={`mt-4 w-full inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold py-2.5 px-4 rounded-xl transition-colors ${
                activeTrack === "NEET"
                  ? "bg-[#0D5EF4] text-white"
                  : "bg-[#EFF7FF] text-[#0D5EF4] hover:bg-blue-100"
              }`}
            >
              <span>
                Preview NEET Full Course Tests ({neetPlan.creatableCount} ready)
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Execution Progress */}
        {generating && progress && (
          <div className="rounded-2xl bg-[#EFF7FF] border border-blue-200 p-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#0B1C39]">
              <span className="inline-flex items-center gap-2 text-[#0D5EF4]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Creating {progress.current} / {progress.total}...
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
            <p className="text-xs text-[#5C6B7F]">
              Generating: <strong>{progress.currentTitle}</strong>
            </p>
          </div>
        )}

        {/* Final Execution Summary Report */}
        {report && (
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              report.failedItems.length > 0
                ? "bg-amber-50/70 border-amber-200"
                : "bg-emerald-50/70 border-emerald-200"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {report.failedItems.length > 0 ? (
                  <AlertCircle className="w-5 h-5 text-amber-700" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                )}
                <div>
                  <h3 className="text-sm font-bold text-[#0B1C39]">
                    {report.trackLabel} — Summary Report
                  </h3>
                  <p className="text-xs text-[#5C6B7F]">
                    {report.normalizedQuestionsCount > 0
                      ? `Normalized ${report.normalizedQuestionsCount} attached question(s) to +4 / -1 marks.`
                      : "All attached questions verified at +4 / -1 marks."}
                    {report.bundleCreatedTitle
                      ? ` Grouped into: ${report.bundleCreatedTitle}.`
                      : ""}
                  </p>
                </div>
              </div>

              <Link
                href="/admin/tests"
                className="text-xs font-bold text-[#0D5EF4] hover:underline inline-flex items-center gap-1"
              >
                <span>Open Tests &amp; Series</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                <span className="block text-xl font-extrabold text-emerald-700">
                  {report.createdFromPapers}
                </span>
                <span className="text-xs font-semibold text-[#5C6B7F]">
                  Created from Papers
                </span>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                <span className="block text-xl font-extrabold text-[#0D5EF4]">
                  {report.createdFromLibrary}
                </span>
                <span className="text-xs font-semibold text-[#5C6B7F]">
                  Created from Library
                </span>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                <span className="block text-xl font-extrabold text-[#0B1C39]">
                  {report.skippedDuplicateCount}
                </span>
                <span className="text-xs font-semibold text-[#5C6B7F]">
                  Skipped Duplicates
                </span>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                <span
                  className={`block text-xl font-extrabold ${
                    report.failedItems.length > 0
                      ? "text-rose-600"
                      : "text-[#0B1C39]"
                  }`}
                >
                  {report.failedItems.length}
                </span>
                <span className="text-xs font-semibold text-[#5C6B7F]">
                  Failed
                </span>
              </div>
            </div>

            {report.failedItems.length > 0 && (
              <div className="bg-white rounded-xl border border-rose-200 p-4 space-y-2">
                <p className="text-xs font-bold text-rose-700">
                  Failed Generations
                </p>
                <ul className="divide-y divide-rose-100 text-xs">
                  {report.failedItems.map((f) => (
                    <li key={f.title} className="py-1.5">
                      <strong className="text-[#0B1C39]">{f.title}:</strong>{" "}
                      <span className="text-rose-700">{f.error}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Dry-Run Preview Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-[#FAFCFF] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#0D5EF4]" />
                  <h3 className="text-base font-bold text-[#0B1C39]">
                    Dry-Run Preview — {activePlan.trackLabel}
                  </h3>
                </div>
                {activePlan.track === "JEE_MAIN" ? (
                  <p className="text-xs text-[#5C6B7F] mt-0.5">
                    {activePlan.pools
                      .map((p) => `${p.subject}: ${p.count}`)
                      .join(", ")}{" "}
                    → Can create{" "}
                    <strong className="text-[#0D5EF4]">
                      {activePlan.maxBundles} Full Course Test
                      {activePlan.maxBundles === 1 ? "" : "s"}
                    </strong>{" "}
                    ({activePlan.creatableCount} new,{" "}
                    {activePlan.duplicateCount} already existing) · 25 / 25 / 25
                    = 75 Qs · 300 Marks.
                  </p>
                ) : (
                  <div className="text-xs text-[#5C6B7F] mt-1 space-y-0.5">
                    <p>
                      <strong className="text-[#0B1C39]">
                        Detected Paper Bundles:
                      </strong>{" "}
                      {activePlan.detectedBundles} (
                      {activePlan.pools
                        .map((p) => `${p.subject}: ${p.count}`)
                        .join(" | ")}
                      )
                    </p>
                    <p>
                      <strong className="text-[#0D5EF4]">
                        Auto-Generated from Library:
                      </strong>{" "}
                      {activePlan.fromLibraryCount} (Total Needed:{" "}
                      {activePlan.totalDesired}) · Pattern:{" "}
                      <strong>45 / 45 / 90 = 180 Qs · 720 Marks</strong> · New:{" "}
                      <strong className="text-[#0B1C39]">
                        {activePlan.creatableCount}
                      </strong>{" "}
                      · Skip Duplicates: {activePlan.duplicateCount}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={loadingPools || generating}
                  onClick={() => void loadPools()}
                  className="inline-flex items-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 disabled:opacity-55 text-[#0D5EF4] text-xs font-bold px-3.5 py-2 rounded-xl transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingPools ? "animate-spin" : ""}`}
                  />
                  <span>Refresh Pools</span>
                </button>

                <button
                  type="button"
                  disabled={
                    loadingPools ||
                    generating ||
                    activePlan.creatableCount === 0
                  }
                  onClick={() => void handleConfirmAndGenerate()}
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-50 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-xs transition-colors"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  <span>
                    {generating
                      ? "Generating..."
                      : `Confirm & Generate All (${activePlan.creatableCount})`}
                  </span>
                </button>
              </div>
            </div>

            {activePlan.track === "NEET" &&
              activePlan.neetLibraryAvailability && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-1 text-[#0D5EF4] font-bold">
                      <Database className="w-3.5 h-3.5" />
                      <span>Question Library Pool:</span>
                    </span>
                    <span className="text-[#0B1C39]">
                      Physics:{" "}
                      <strong>
                        {activePlan.neetLibraryAvailability.Physics}
                      </strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className="text-[#0B1C39]">
                      Chemistry:{" "}
                      <strong>
                        {activePlan.neetLibraryAvailability.Chemistry}
                      </strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className="text-[#0B1C39]">
                      Botany:{" "}
                      <strong>
                        {activePlan.neetLibraryAvailability.Botany}
                      </strong>
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className="text-[#0B1C39]">
                      Zoology:{" "}
                      <strong>
                        {activePlan.neetLibraryAvailability.Zoology}
                      </strong>
                    </span>
                    {activePlan.neetLibraryAvailability.Biology > 0 && (
                      <>
                        <span className="text-slate-300">|</span>
                        <span className="text-[#0B1C39]">
                          Biology (Fallback):{" "}
                          <strong>
                            {activePlan.neetLibraryAvailability.Biology}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>

                  {activePlan.neetLibraryWarnings.length > 0 && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <ul className="space-y-0.5">
                        {activePlan.neetLibraryWarnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
          </div>

          <div className="px-6 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B1C39]">
              <input
                type="checkbox"
                checked={groupInTestSeries}
                disabled={generating}
                onChange={(e) => setGroupInTestSeries(e.target.checked)}
                className="w-4 h-4 accent-[#0D5EF4]"
              />
              <span>
                Also group newly created tests into a Test Series Bundle
              </span>
            </label>
            <span className="text-[11px] font-semibold text-[#5C6B7F]">
              Forces +4 / -1 marks on every question · Price ₹59 · Published.
            </span>
          </div>

          {loadingPools ? (
            <div className="p-10 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#0D5EF4] mx-auto" />
              <p className="text-xs font-semibold text-[#5C6B7F]">
                Scanning single-subject paper pools &amp; Question Library...
              </p>
            </div>
          ) : loadError ? (
            <div className="p-8 text-center space-y-3">
              <AlertCircle className="w-7 h-7 text-rose-600 mx-auto" />
              <p className="text-sm font-bold text-[#0B1C39]">
                Unable to Load Paper Pools
              </p>
              <p className="text-xs text-rose-700">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadPools()}
                className="inline-flex items-center gap-1.5 bg-[#0D5EF4] text-white text-xs font-bold px-4 py-2 rounded-xl"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : activePlan.plannedTests.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#0B1C39]">
                {activeTrack === "JEE_MAIN"
                  ? "Insufficient Single-Subject Papers to Form JEE Full Course Tests"
                  : "No NEET Full Course Tests Planned"}
              </p>
              <p className="text-xs text-[#5C6B7F] max-w-lg mx-auto">
                {activeTrack === "JEE_MAIN"
                  ? "At least 1 single-subject Physics (25 Qs), 1 Chemistry (25 Qs), and 1 Mathematics (25 Qs) paper under Engineering / JEE Main are required."
                  : "Enter a Total NEET Tests Needed count above 0 to auto-generate tests from the Question Library, or add single-subject Physics, Chemistry, and Biology papers."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                  <tr>
                    <th className="py-3 px-4 w-14 text-center">Sr. No.</th>
                    <th className="py-3 px-4">Generated Title</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Subject Breakdown &amp; Adjustments</th>
                    <th className="py-3 px-4 text-center">Total Qs</th>
                    <th className="py-3 px-4 text-center">Total Marks</th>
                    <th className="py-3 px-4 text-center">Price</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activePlan.plannedTests.map((t, idx) => {
                    const adj = t.neetAdjustment;
                    const trimmedLabels: string[] = [];
                    const toppedLabels: string[] = [];
                    if (adj && t.sourceType === "COMBINED_PAPERS") {
                      if (adj.Physics.trimmed > 0) {
                        trimmedLabels.push(`Phy -${adj.Physics.trimmed}`);
                      }
                      if (adj.Chemistry.trimmed > 0) {
                        trimmedLabels.push(`Chem -${adj.Chemistry.trimmed}`);
                      }
                      if (adj.Biology.trimmed > 0) {
                        trimmedLabels.push(`Bio -${adj.Biology.trimmed}`);
                      }
                      if (adj.Physics.toppedUp > 0) {
                        toppedLabels.push(`Phy +${adj.Physics.toppedUp}`);
                      }
                      if (adj.Chemistry.toppedUp > 0) {
                        toppedLabels.push(`Chem +${adj.Chemistry.toppedUp}`);
                      }
                      if (adj.Biology.toppedUp > 0) {
                        toppedLabels.push(`Bio +${adj.Biology.toppedUp}`);
                      }
                    }

                    const bioTotal =
                      t.subjectBreakdown.Botany +
                      t.subjectBreakdown.Zoology +
                      t.subjectBreakdown.Biology;

                    return (
                      <tr key={t.title} className="hover:bg-[#F8FBFF] align-top">
                        <td className="py-3 px-4 text-center font-bold text-[#5C6B7F] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-[#0B1C39]">{t.title}</p>
                          <p className="text-[11px] text-[#5C6B7F]">
                            {t.mainCategory} · {t.examCategory} ·{" "}
                            {t.durationMinutes} min
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {t.sourceType === "QUESTION_LIBRARY" ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px]">
                              From Question Library
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4] border border-blue-200 font-bold text-[11px]">
                              Combined Papers
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 space-y-1.5">
                          {t.sourceType === "COMBINED_PAPERS" &&
                            t.sourcePapers.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {t.sourcePapers.map((sp) => (
                                  <span
                                    key={sp.paperId}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F4F7FB] border border-slate-200/80 text-[11px] font-semibold text-[#0B1C39]"
                                  >
                                    <span className="text-[#0D5EF4] font-bold">
                                      {sp.subject}:
                                    </span>
                                    <span className="truncate max-w-[140px]">
                                      {sp.paperTitle}
                                    </span>
                                    <span className="text-[#5C6B7F]">
                                      ({sp.questionCount})
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}

                          {activePlan.track === "NEET" ? (
                            <p className="text-[11px] text-[#5C6B7F]">
                              Phy:{" "}
                              <strong>{t.subjectBreakdown.Physics}</strong> ·
                              Chem:{" "}
                              <strong>{t.subjectBreakdown.Chemistry}</strong> ·
                              Bio: <strong>{bioTotal}</strong>{" "}
                              <span className="text-[10px]">
                                (Bot {t.subjectBreakdown.Botany} / Zoo{" "}
                                {t.subjectBreakdown.Zoology}
                                {t.subjectBreakdown.Biology > 0
                                  ? ` / Bio ${t.subjectBreakdown.Biology}`
                                  : ""}
                                )
                              </span>
                            </p>
                          ) : (
                            <p className="text-[11px] text-[#5C6B7F]">
                              Phy:{" "}
                              <strong>{t.subjectBreakdown.Physics}</strong> ·
                              Chem:{" "}
                              <strong>{t.subjectBreakdown.Chemistry}</strong> ·
                              Math:{" "}
                              <strong>{t.subjectBreakdown.Mathematics}</strong>
                            </p>
                          )}

                          {(trimmedLabels.length > 0 ||
                            toppedLabels.length > 0) && (
                            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                              {trimmedLabels.length > 0 && (
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0B1C39]">
                                  Trimmed: {trimmedLabels.join(", ")}
                                </span>
                              )}
                              {toppedLabels.length > 0 && (
                                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  Topped Up from Library:{" "}
                                  {toppedLabels.join(", ")}
                                </span>
                              )}
                            </div>
                          )}

                          {t.shortageWarning && (
                            <p className="text-[11px] font-semibold text-amber-700">
                              {t.shortageWarning}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#0B1C39]">
                          {t.totalQuestions}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#0B1C39]">
                          {t.totalMarks}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#0D5EF4]">
                          ₹{t.price}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {t.isDuplicate ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                              Exists · Skip
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                              Ready
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <FixTestMarksModal
        open={showFixMarksModal}
        onClose={() => setShowFixMarksModal(false)}
        onCompleted={loadPools}
      />
    </AdminShell>
  );
}
