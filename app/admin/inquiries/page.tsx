"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, MessageSquare, Phone, Search } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { ApplicationStatus } from "@/lib/types/platform";
import {
  formatShortInquiryId,
  INQUIRY_STATUS_OPTIONS,
  parseInquiryCourses,
  STATUS_BADGE,
  VERTICAL_BADGE,
} from "@/lib/utils/inquiry-helpers";

export default function AdminInquiriesPage() {
  const router = useRouter();
  const { inquiries } = usePlatform();
  const [verticalFilter, setVerticalFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = inquiries.filter((i) => {
    const matchesVertical =
      verticalFilter === "All" || i.applicationType === verticalFilter;
    const matchesStatus =
      statusFilter === "All" || i.currentStatus === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      i.id.toLowerCase().includes(q) ||
      i.studentName.toLowerCase().includes(q) ||
      i.studentPhone.toLowerCase().includes(q) ||
      i.selectedCourse.toLowerCase().includes(q);
    return matchesVertical && matchesStatus && matchesSearch;
  });

  return (
    <AdminShell
      title="Admission Inquiries Management"
      subtitle="Filter by vertical or status, and open any inquiry to review details, assign counselors, and log follow-ups."
    >
      <div className="space-y-6">
        {/* Filters & Search Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {["All", "Engineering", "Medical", "Technical", "General"].map(
                (v) => {
                  const count =
                    v === "All"
                      ? inquiries.length
                      : inquiries.filter((i) => i.applicationType === v).length;
                  const active = verticalFilter === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVerticalFilter(v)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
                        active
                          ? "bg-[#0D5EF4] text-white shadow-sm"
                          : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                      }`}
                    >
                      {v}{" "}
                      <span
                        className={`ml-1 ${
                          active ? "text-blue-100" : "text-[#5C6B7F]"
                        }`}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                }
              )}
            </div>

            <span className="text-xs font-semibold text-[#5C6B7F] shrink-0">
              Showing{" "}
              <strong className="text-[#0B1C39]">{filtered.length}</strong> of{" "}
              {inquiries.length} record(s)
            </span>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by student name, phone, course, or ID..."
                className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "All" | ApplicationStatus)
              }
              className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {INQUIRY_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table / Empty State */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={
              inquiries.length === 0
                ? "No admission inquiries received yet"
                : "No inquiries match your current filter"
            }
            description={
              inquiries.length === 0
                ? "Inquiries submitted from the public Contact Form, Admission Profiling Form, or Student Portal will appear here."
                : "Try clearing your search query or switching vertical and status filters."
            }
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                  <tr>
                    <th className="py-3.5 px-5">Inquiry</th>
                    <th className="py-3.5 px-5">Student &amp; Phone</th>
                    <th className="py-3.5 px-5">Vertical</th>
                    <th className="py-3.5 px-5">Course / Track</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5">Counselor</th>
                    <th className="py-3.5 px-5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((inq) => {
                    const tracks = parseInquiryCourses(inq.selectedCourse);
                    const detailHref = `/admin/inquiries/${encodeURIComponent(inq.id)}`;
                    return (
                      <tr
                        key={inq.id}
                        onClick={() => router.push(detailHref)}
                        className="cursor-pointer hover:bg-[#FAFCFF] transition-colors align-middle"
                      >
                        <td className="py-4 px-5 whitespace-nowrap">
                          <span
                            title={inq.id}
                            className="font-mono text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-1 rounded-md inline-block"
                          >
                            {formatShortInquiryId(inq.id)}
                          </span>
                          <div className="mt-1 text-[11px] text-[#5C6B7F]">
                            {inq.submissionDate}
                          </div>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="font-bold text-[#0B1C39]">
                            {inq.studentName}
                          </div>
                          <a
                            href={`tel:${inq.studentPhone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#5C6B7F] hover:text-[#0D5EF4]"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{inq.studentPhone}</span>
                          </a>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              VERTICAL_BADGE[inq.applicationType]
                            }`}
                          >
                            {inq.applicationType}
                          </span>
                        </td>

                        <td className="py-4 px-5 min-w-[220px] max-w-[300px]">
                          <div className="flex flex-wrap gap-1.5">
                            {tracks.slice(0, 2).map((track) => (
                              <span
                                key={track}
                                className="text-[11px] font-semibold bg-[#F3F6FA] text-[#0B1C39] px-2.5 py-1 rounded-md truncate max-w-[200px]"
                                title={track}
                              >
                                {track}
                              </span>
                            ))}
                            {tracks.length > 2 && (
                              <span className="text-[11px] font-bold bg-slate-100 text-[#5C6B7F] px-2 py-1 rounded-md">
                                +{tracks.length - 2} more
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              STATUS_BADGE[inq.currentStatus]
                            }`}
                          >
                            {inq.currentStatus}
                          </span>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap text-xs">
                          {inq.assignedCounselor === "Unassigned" ? (
                            <span className="text-slate-400 font-medium">
                              Unassigned
                            </span>
                          ) : (
                            <span className="font-semibold text-[#0B1C39]">
                              {inq.assignedCounselor}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <Link
                            href={detailHref}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#EFF7FF] hover:bg-[#0D5EF4] text-[#0D5EF4] hover:text-white px-3.5 py-2 rounded-full transition-colors"
                          >
                            <span>Manage</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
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
    </AdminShell>
  );
}
