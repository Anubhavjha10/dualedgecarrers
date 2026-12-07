"use client";

import React from "react";
import { BarChart3 } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function AdminAnalyticsPage() {
  const { results, testPapers, inquiries } = usePlatform();

  const avgAccuracy =
    results.length > 0
      ? Math.round(
          results.reduce((s, r) => s + r.accuracyPercentage, 0) / results.length
        )
      : 0;

  return (
    <AdminShell
      title="Results & Analytics"
      subtitle="Platform-wide mock test attempt statistics and accuracy overview."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-semibold text-[#5C6B7F]">
              Total Test Attempts
            </span>
            <p className="mt-1 text-3xl font-extrabold text-[#0B1C39]">
              {results.length}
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
          {results.length === 0 ? (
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
                    <th className="py-3 px-4">Test Title</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Accuracy</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3.5 px-4 font-bold text-[#0B1C39]">
                        {r.testTitle}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5C6B7F]">
                        {r.examCategory}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#0D5EF4]">
                        {r.score} / {r.maxMarks}
                      </td>
                      <td className="py-3.5 px-4 font-semibold">
                        {r.accuracyPercentage}%
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#5C6B7F]">
                        {r.submittedAt}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
