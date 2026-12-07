"use client";

import React, { useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  Edit3,
  MessageSquare,
  Phone,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { ApplicationStatus, Inquiry } from "@/lib/types/platform";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "Submitted",
  "Under Review",
  "Counselor Assigned",
  "Documents Required",
  "Counseling In Progress",
  "Admission Guidance Completed",
  "Closed",
];

const VERTICAL_BADGE: Record<Inquiry["applicationType"], string> = {
  Engineering: "bg-blue-50 text-[#0D5EF4] border border-blue-100",
  Medical: "bg-teal-50 text-teal-700 border border-teal-100",
  Technical: "bg-indigo-50 text-indigo-700 border border-indigo-100",
  General: "bg-slate-100 text-slate-700 border border-slate-200",
};

const STATUS_BADGE: Record<ApplicationStatus, string> = {
  Submitted: "bg-[#EFF7FF] text-[#0D5EF4]",
  "Under Review": "bg-amber-50 text-amber-800",
  "Counselor Assigned": "bg-indigo-50 text-indigo-700",
  "Documents Required": "bg-orange-50 text-orange-800",
  "Counseling In Progress": "bg-cyan-50 text-cyan-800",
  "Admission Guidance Completed": "bg-emerald-50 text-emerald-700",
  Closed: "bg-slate-100 text-slate-600",
};

function formatShortId(id: string): string {
  if (id.includes("-") && id.length > 16) {
    return `#${id.slice(0, 8).toUpperCase()}`;
  }
  return id;
}

function parseCourses(selectedCourse: string): string[] {
  return selectedCourse
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseStructuredMessage(
  raw: string
): Array<{ label: string; value: string }> | null {
  if (!raw.includes("|")) return null;
  const parts = raw
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);

  const pairs: Array<{ label: string; value: string }> = [];
  for (const part of parts) {
    const colonIdx = part.indexOf(":");
    if (colonIdx <= 0) return null;
    const label = part.slice(0, colonIdx).trim();
    const value = part
      .slice(colonIdx + 1)
      .trim()
      .replace(/%{2,}/g, "%");
    if (label && value) {
      pairs.push({ label, value });
    }
  }
  return pairs.length >= 2 ? pairs : null;
}

export default function AdminInquiriesPage() {
  const { inquiries, updateInquiryAdmin } = usePlatform();
  const [verticalFilter, setVerticalFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [editing, setEditing] = useState<Inquiry | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const [counselor, setCounselor] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Submitted");
  const [followUpDate, setFollowUpDate] = useState("");
  const [counselorNote, setCounselorNote] = useState("");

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

  const openEditor = (inq: Inquiry) => {
    setEditing(inq);
    setCopiedId(false);
    setCounselor(inq.assignedCounselor);
    setStatus(inq.currentStatus);
    setFollowUpDate(inq.followUpDate ?? "");
    // Avoid duplicating the structured intake summary inside the notes textarea
    const existingNote =
      inq.internalNotes && inq.internalNotes !== inq.message
        ? inq.internalNotes
        : "";
    setCounselorNote(existingNote);
  };

  const handleCopyId = (id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const trimmedNote = counselorNote.trim();
    updateInquiryAdmin(editing.id, {
      assignedCounselor: counselor.trim() || "Unassigned",
      currentStatus: status,
      followUpDate,
      internalNotes: trimmedNote || editing.message,
    });
    setEditing(null);
  };

  const structuredFields = editing
    ? parseStructuredMessage(editing.message)
    : null;
  const modalCourses = editing ? parseCourses(editing.selectedCourse) : [];

  return (
    <AdminShell
      title="Admission Inquiries Management"
      subtitle="Filter by vertical, assign counselors, review student profiling details, and update follow-up status."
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
              Showing <strong className="text-[#0B1C39]">{filtered.length}</strong>{" "}
              of {inquiries.length} record(s)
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
              {STATUS_OPTIONS.map((st) => (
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
                    const tracks = parseCourses(inq.selectedCourse);
                    return (
                      <tr
                        key={inq.id}
                        className="hover:bg-[#FAFCFF] transition-colors align-middle"
                      >
                        <td className="py-4 px-5 whitespace-nowrap">
                          <span
                            title={inq.id}
                            className="font-mono text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-1 rounded-md inline-block"
                          >
                            {formatShortId(inq.id)}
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
                          <button
                            type="button"
                            onClick={() => openEditor(inq)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#EFF7FF] hover:bg-[#0D5EF4] text-[#0D5EF4] hover:text-white px-3.5 py-2 rounded-full transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Update</span>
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

      {/* Manage / Update Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-1 rounded-md">
                    {formatShortId(editing.id)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyId(editing.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C6B7F] hover:text-[#0D5EF4] px-2 py-0.5 rounded-md bg-slate-100"
                    title={editing.id}
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Full ID</span>
                      </>
                    )}
                  </button>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      VERTICAL_BADGE[editing.applicationType]
                    }`}
                  >
                    {editing.applicationType}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-[#0B1C39]">
                  {editing.studentName}
                </h3>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#5C6B7F]">
                  <a
                    href={`tel:${editing.studentPhone}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#0B1C39] hover:text-[#0D5EF4]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#0D5EF4]" />
                    <span>{editing.studentPhone}</span>
                  </a>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0D5EF4]" />
                    <span>Submitted: {editing.submissionDate}</span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selected Courses / Services */}
            {modalCourses.length > 0 && (
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F] mb-2">
                  Selected Courses / Services
                </span>
                <div className="flex flex-wrap gap-2">
                  {modalCourses.map((course) => (
                    <span
                      key={course}
                      className="text-xs font-semibold bg-[#EFF7FF] text-[#0D5EF4] px-3 py-1 rounded-full"
                    >
                      {course}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Structured Student Details OR Plain Message */}
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 space-y-2.5">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                {structuredFields ? "Student Intake Details" : "Inquiry Message"}
              </span>
              {structuredFields ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {structuredFields.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-white border border-slate-100 px-3 py-2"
                    >
                      <span className="block text-[11px] font-semibold text-[#5C6B7F]">
                        {item.label}
                      </span>
                      <span className="text-xs font-bold text-[#0B1C39] break-words">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-[#0B1C39] leading-relaxed">
                  {editing.message}
                </p>
              )}
            </div>

            {/* Counselor Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                  Assigned Counselor
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={counselor}
                    onChange={(e) => setCounselor(e.target.value)}
                    placeholder="Counselor name"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-9 pr-3 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as ApplicationStatus)
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                  Follow-up Date
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                Counselor Follow-up Notes
              </label>
              <textarea
                rows={3}
                value={counselorNote}
                onChange={(e) => setCounselorNote(e.target.value)}
                placeholder="Add counselor call summary, remarks, or next action..."
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1C39] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold shadow-sm transition-colors"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
