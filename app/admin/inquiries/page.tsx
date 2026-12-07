"use client";

import React, { useState } from "react";
import { Edit3, MessageSquare, X } from "lucide-react";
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

export default function AdminInquiriesPage() {
  const { inquiries, updateInquiryAdmin } = usePlatform();
  const [verticalFilter, setVerticalFilter] = useState("All");
  const [editing, setEditing] = useState<Inquiry | null>(null);

  const [counselor, setCounselor] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Submitted");
  const [followUpDate, setFollowUpDate] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  const filtered = inquiries.filter(
    (i) => verticalFilter === "All" || i.applicationType === verticalFilter
  );

  const openEditor = (inq: Inquiry) => {
    setEditing(inq);
    setCounselor(inq.assignedCounselor);
    setStatus(inq.currentStatus);
    setFollowUpDate(inq.followUpDate ?? "");
    setInternalNotes(inq.internalNotes ?? "");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateInquiryAdmin(editing.id, {
      assignedCounselor: counselor,
      currentStatus: status,
      followUpDate,
      internalNotes,
    });
    setEditing(null);
  };

  return (
    <AdminShell
      title="Admission Inquiries Management"
      subtitle="Filter by Engineering, Medical, or Technical verticals, assign counselors, and log follow-up notes."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {["All", "Engineering", "Medical", "Technical", "General"].map(
              (v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVerticalFilter(v)}
                  className={`px-4 py-2 rounded-full text-xs font-bold ${
                    verticalFilter === v
                      ? "bg-[#0D5EF4] text-white"
                      : "bg-white border border-slate-200 text-[#0B1C39]"
                  }`}
                >
                  {v}
                </button>
              )
            )}
          </div>
          <span className="text-xs font-semibold text-[#5C6B7F]">
            {filtered.length} Inquiry Record(s)
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={
              inquiries.length === 0
                ? "No admission inquiries received yet"
                : "No inquiries in this vertical"
            }
            description={
              inquiries.length === 0
                ? "Inquiries submitted from the public Contact Form or Student Portal will appear here."
                : "Switch the vertical filter to All to view all received inquiries."
            }
          />
        ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
                <tr>
                  <th className="py-3.5 px-5">Inquiry ID</th>
                  <th className="py-3.5 px-5">Student &amp; Phone</th>
                  <th className="py-3.5 px-5">Vertical</th>
                  <th className="py-3.5 px-5">Course / Track</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5">Counselor</th>
                  <th className="py-3.5 px-5 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((inq) => (
                  <tr key={inq.id} className="hover:bg-[#FAFCFF]">
                    <td className="py-4 px-5 font-bold text-[#0D5EF4] whitespace-nowrap">
                      {inq.id}
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-bold text-[#0B1C39]">
                        {inq.studentName}
                      </div>
                      <div className="text-xs text-[#5C6B7F]">
                        {inq.studentPhone}
                      </div>
                    </td>
                    <td className="py-4 px-5 font-semibold">
                      {inq.applicationType}
                    </td>
                    <td className="py-4 px-5 text-xs text-[#5C6B7F] max-w-xs">
                      {inq.selectedCourse}
                    </td>
                    <td className="py-4 px-5">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                        {inq.currentStatus}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-xs font-semibold">
                      {inq.assignedCounselor}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditor(inq)}
                        className="inline-flex items-center gap-1 text-xs font-bold bg-[#EFF7FF] text-[#0D5EF4] px-3.5 py-1.5 rounded-full"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Update</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold text-[#0D5EF4]">
                  {editing.id}
                </span>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  {editing.studentName} — {editing.applicationType}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-3 text-xs text-[#5C6B7F]">
              <strong className="text-[#0B1C39]">Message:</strong>{" "}
              {editing.message}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Assigned Counselor
                </label>
                <input
                  type="text"
                  value={counselor}
                  onChange={(e) => setCounselor(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as ApplicationStatus)
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Follow-up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Internal Counselor Notes
              </label>
              <textarea
                rows={3}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-full bg-slate-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#0D5EF4] text-white text-xs font-bold"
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
