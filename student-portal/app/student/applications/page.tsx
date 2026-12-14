"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, ClipboardList, FilePlus2, UserCheck } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { ApplicationStatus } from "@/lib/types/platform";

const ALL_STATUSES: ApplicationStatus[] = [
  "Submitted",
  "Under Review",
  "Counselor Assigned",
  "Documents Required",
  "Counseling In Progress",
  "Admission Guidance Completed",
  "Closed",
];

export default function StudentApplicationsPage() {
  const { applications } = usePlatform();
  const [selectedId, setSelectedId] = useState<string>(
    applications[0]?.id ?? ""
  );

  const selected =
    applications.find((a) => a.id === selectedId) ?? applications[0];

  const activeStageIndex = selected
    ? ALL_STATUSES.indexOf(selected.status)
    : 0;

  return (
    <StudentShell
      title="Admission Applications"
      subtitle="Track submitted admission profiling applications, counselor assignment, and progress timeline."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#5C6B7F]">
            Showing <strong className="text-[#0B1C39]">{applications.length}</strong>{" "}
            application record(s)
          </p>
          <Link
            href="/student/apply"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Submit New Application</span>
          </Link>
        </div>

        {applications.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No admission applications submitted yet"
            description="Complete your admission profiling form to generate a reference number and track counselor progress."
            action={{ label: "Apply for Admission", href: "/student/apply" }}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Application List */}
          <div className="lg:col-span-5 space-y-3">
            {applications.map((app) => {
              const isSelected = app.id === selected?.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedId(app.id)}
                  className={`w-full text-left rounded-2xl border p-5 transition-all ${
                    isSelected
                      ? "bg-white border-[#0D5EF4] shadow-md ring-2 ring-[#0D5EF4]/15"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0D5EF4]">
                      {app.referenceNumber}
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                      {app.status}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-[#0B1C39]">
                    {app.stream}
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6B7F]">
                    Submitted: {app.submittedAt} • Budget: {app.annualFeeBudget}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Application Details + Visual Timeline */}
          {selected && (
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-[#0D5EF4]">
                    Reference #{selected.referenceNumber}
                  </span>
                  <h2 className="mt-1 text-xl font-bold text-[#0B1C39]">
                    {selected.studentName} — {selected.stream}
                  </h2>
                  <p className="mt-1 text-xs text-[#5C6B7F]">
                    Last updated: {selected.lastUpdated}
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl bg-[#FAFCFF] border border-slate-200 px-3.5 py-2 text-xs">
                  <UserCheck className="w-4 h-4 text-[#0D5EF4]" />
                  <div>
                    <span className="text-[#5C6B7F] block">Counselor</span>
                    <strong className="text-[#0B1C39]">
                      {selected.assignedCounselor}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Application Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-[#FAFCFF] p-3.5 border border-slate-100">
                  <span className="text-xs text-[#5C6B7F] block">
                    Target Examinations
                  </span>
                  <span className="font-semibold text-[#0B1C39]">
                    {selected.targetExams.join(", ") || "—"}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAFCFF] p-3.5 border border-slate-100">
                  <span className="text-xs text-[#5C6B7F] block">
                    Selected Packages
                  </span>
                  <span className="font-semibold text-[#0B1C39]">
                    {selected.packages.join(", ") || "—"}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAFCFF] p-3.5 border border-slate-100">
                  <span className="text-xs text-[#5C6B7F] block">
                    College Segment
                  </span>
                  <span className="font-semibold text-[#0B1C39]">
                    {selected.targetSegment}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAFCFF] p-3.5 border border-slate-100">
                  <span className="text-xs text-[#5C6B7F] block">
                    Annual Fee Budget
                  </span>
                  <span className="font-semibold text-[#0B1C39]">
                    {selected.annualFeeBudget}
                  </span>
                </div>
              </div>

              {/* 7-Stage Visual Application Tracking Timeline */}
              <div>
                <h3 className="text-sm font-bold text-[#0B1C39] mb-4">
                  Application Tracking Timeline
                </h3>
                <div className="space-y-3">
                  {ALL_STATUSES.map((stage, idx) => {
                    const completed = idx <= activeStageIndex;
                    const isCurrent = idx === activeStageIndex;
                    const event = selected.timeline.find(
                      (t) => t.status === stage
                    );
                    return (
                      <div key={stage} className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                          {completed ? (
                            <CheckCircle2
                              className={`w-5 h-5 ${
                                isCurrent ? "text-[#0D5EF4]" : "text-emerald-500"
                              }`}
                            />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300" />
                          )}
                        </div>
                        <div className="flex-1 pb-2 border-b border-slate-100 last:border-b-0">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-sm font-bold ${
                                completed ? "text-[#0B1C39]" : "text-slate-400"
                              }`}
                            >
                              {stage}
                            </span>
                            {event && (
                              <span className="text-[11px] font-semibold text-[#5C6B7F]">
                                {event.date}
                              </span>
                            )}
                          </div>
                          {event && (
                            <p className="text-xs text-[#5C6B7F] mt-0.5">
                              {event.note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
        )}
      </div>
    </StudentShell>
  );
}
