"use client";

import React, { useMemo, useState } from "react";
import { BarChart3, Eye, ShieldAlert, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  MAX_CHEATING_ATTEMPTS,
  loadResultSecurityArchive,
} from "@/lib/services/exam-security";
import type { TestResult } from "@/lib/types/platform";

export default function AdminAnalyticsPage() {
  const { results, testPapers, inquiries, students } = usePlatform();
  const [inspectResult, setInspectResult] = useState<TestResult | null>(null);

  const enrichedResults = useMemo(() => {
    const archive = loadResultSecurityArchive();
    const studentMap = new Map(students.map((s) => [s.id, s.fullName]));
    const paperMap = new Map(testPapers.map((p) => [p.id, p]));

    const merged = results.map((r) => {
      const archived = archive[r.id] ?? archive[r.attemptId];
      const studentName =
        r.studentName || archived?.studentName || studentMap.get(r.studentId);
      if (!archived) {
        return {
          ...r,
          studentName,
          status: r.status ?? ("Completed" as const),
          cheatingAttempts: r.cheatingAttempts ?? 0,
        };
      }
      return {
        ...r,
        studentName,
        status:
          r.status === "Cheating Detected"
            ? ("Cheating Detected" as const)
            : archived.status,
        cheatingAttempts: Math.max(
          r.cheatingAttempts ?? 0,
          archived.cheatingAttempts
        ),
        finalViolationReason:
          r.finalViolationReason ?? archived.finalViolationReason,
        autoSubmitted: Boolean(r.autoSubmitted) || archived.autoSubmitted,
        violations:
          r.violations && r.violations.length > 0
            ? r.violations
            : archived.violations,
      };
    });

    // Also include archived security attempts (e.g. captured before admin session sync) not yet in results
    const existingIds = new Set(
      merged.flatMap((m) => [m.id, m.attemptId].filter(Boolean))
    );
    const seenKeys = new Set<string>();
    for (const [key, entry] of Object.entries(archive)) {
      if (existingIds.has(key) || (entry.attemptId && existingIds.has(entry.attemptId))) {
        continue;
      }
      const dedupKey = `${entry.attemptId ?? key}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);
      const paper = paperMap.get(entry.testPaperId);
      merged.push({
        id: key,
        attemptId: entry.attemptId ?? key,
        studentId: entry.studentId,
        studentName: entry.studentName || studentMap.get(entry.studentId),
        testPaperId: entry.testPaperId,
        testTitle: paper?.title ?? "Exam Attempt",
        examCategory: paper?.examCategory ?? "Mock Test",
        score: 0,
        maxMarks: paper?.maxMarks ?? 0,
        correctCount: 0,
        incorrectCount: 0,
        unansweredCount: paper?.totalQuestions ?? 0,
        accuracyPercentage: 0,
        timeTakenSeconds: 0,
        submittedAt: entry.recordedAt.split("T")[0],
        status: entry.status,
        cheatingAttempts: entry.cheatingAttempts,
        finalViolationReason: entry.finalViolationReason,
        autoSubmitted: entry.autoSubmitted,
        violations: entry.violations,
        evaluations: [],
      });
    }

    return merged;
  }, [results, students, testPapers]);

  const cheatingCount = enrichedResults.filter(
    (r) => r.status === "Cheating Detected"
  ).length;

  const avgAccuracy =
    enrichedResults.length > 0
      ? Math.round(
          enrichedResults.reduce((s, r) => s + r.accuracyPercentage, 0) /
            enrichedResults.length
        )
      : 0;

  return (
    <AdminShell
      title="Results & Analytics"
      subtitle="Platform-wide mock test attempt statistics, security violations, and accuracy overview."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-semibold text-[#5C6B7F]">
              Total Test Attempts
            </span>
            <p className="mt-1 text-3xl font-extrabold text-[#0B1C39]">
              {enrichedResults.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-semibold text-[#5C6B7F]">
              Average Accuracy
            </span>
            <p className="mt-1 text-3xl font-extrabold text-[#0D5EF4]">
              {avgAccuracy}%
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-semibold text-[#5C6B7F]">
              Cheating Detected
            </span>
            <p className="mt-1 text-3xl font-extrabold text-rose-600">
              {cheatingCount}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-semibold text-[#5C6B7F]">
              Published Tests / Inquiries
            </span>
            <p className="mt-1 text-3xl font-extrabold text-[#0B1C39]">
              {testPapers.length} / {inquiries.length}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-[#0D5EF4]" />
            <span>Recent Student Test Attempts</span>
          </h2>
          {enrichedResults.length === 0 ? (
            <EmptyState
              compact
              icon={BarChart3}
              title="No test attempts recorded yet"
              description="Student test scores and accuracy analytics will appear here once mock tests are attempted."
              className="border-0 rounded-none"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
                  <tr>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Test Title</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Accuracy</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Security Reason</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrichedResults.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAFCFF]">
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#0B1C39]">
                        {r.studentName || r.studentId}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#0B1C39]">
                        <div>{r.testTitle}</div>
                        <div className="text-[11px] font-medium text-[#5C6B7F]">
                          {r.examCategory}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#0D5EF4]">
                        {r.score} / {r.maxMarks}
                      </td>
                      <td className="py-3.5 px-4 font-semibold">
                        {r.accuracyPercentage}%
                      </td>
                      <td className="py-3.5 px-4">
                        {r.status === "Cheating Detected" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 whitespace-nowrap">
                            <ShieldAlert className="w-3 h-3" />
                            <span>
                              Cheating Detected ({r.cheatingAttempts ?? 3}/
                              {MAX_CHEATING_ATTEMPTS})
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 whitespace-nowrap">
                            Completed
                            {(r.cheatingAttempts ?? 0) > 0
                              ? ` (${r.cheatingAttempts}/${MAX_CHEATING_ATTEMPTS})`
                              : ""}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5C6B7F] max-w-xs truncate">
                        {r.finalViolationReason || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5C6B7F] whitespace-nowrap">
                        {r.submittedAt}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectResult(r)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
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

      {inspectResult && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  {inspectResult.testTitle}
                </h3>
                <p className="text-xs text-[#5C6B7F]">
                  Student: {inspectResult.studentName || inspectResult.studentId} •{" "}
                  Submitted {inspectResult.submittedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectResult(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B1C39]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-xl bg-[#EFF7FF] p-3">
                <div className="font-extrabold text-base text-[#0D5EF4]">
                  {inspectResult.score}/{inspectResult.maxMarks}
                </div>
                <div className="text-[#5C6B7F]">Score</div>
              </div>
              <div
                className={`rounded-xl p-3 ${
                  inspectResult.status === "Cheating Detected"
                    ? "bg-rose-50 text-rose-800"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                <div className="font-extrabold text-base">
                  {inspectResult.status ?? "Completed"}
                </div>
                <div>
                  Attempts: {inspectResult.cheatingAttempts ?? 0}/
                  {MAX_CHEATING_ATTEMPTS}
                </div>
              </div>
              <div className="rounded-xl bg-slate-100 p-3">
                <div className="font-extrabold text-base text-[#0B1C39]">
                  {inspectResult.autoSubmitted ? "Auto" : "Manual"}
                </div>
                <div className="text-[#5C6B7F]">Submission</div>
              </div>
            </div>

            {inspectResult.finalViolationReason && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900">
                <strong>Final Violation Reason:</strong>{" "}
                {inspectResult.finalViolationReason}
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                Recorded Violation Timeline ({inspectResult.violations?.length ?? 0})
              </h4>
              {!inspectResult.violations || inspectResult.violations.length === 0 ? (
                <p className="text-xs text-[#5C6B7F] bg-[#FAFCFF] rounded-xl p-3 border border-slate-200">
                  No security violations recorded for this attempt.
                </p>
              ) : (
                inspectResult.violations.map((v) => (
                  <div
                    key={`${v.violationNumber}-${v.occurredAt}`}
                    className="rounded-xl border border-slate-200 bg-[#FAFCFF] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-[#0B1C39]">
                      <span>
                        #{v.violationNumber} • {v.reasonLabel}
                      </span>
                      <span
                        className={
                          v.triggeredAutoSubmit
                            ? "text-rose-700"
                            : v.recoveredWithinGrace
                              ? "text-emerald-700"
                              : "text-amber-700"
                        }
                      >
                        {v.triggeredAutoSubmit
                          ? "Auto-Submitted"
                          : v.recoveredWithinGrace
                            ? "Recovered (<10s)"
                            : "Unrecovered"}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5C6B7F]">
                      Timestamp: {v.occurredAt}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
