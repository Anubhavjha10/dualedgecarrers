"use client";

import React, { useState } from "react";
import { ClipboardList, Edit3, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type {
  AdmissionApplication,
  ApplicationStatus,
} from "@/lib/types/platform";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "Submitted",
  "Under Review",
  "Counselor Assigned",
  "Documents Required",
  "Counseling In Progress",
  "Admission Guidance Completed",
  "Closed",
];

export default function AdminApplicationsPage() {
  const { applications, updateApplicationAdmin } = usePlatform();
  const [editing, setEditing] = useState<AdmissionApplication | null>(null);
  const [counselor, setCounselor] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Submitted");
  const [priority, setPriority] = useState<"Hot" | "Warm" | "Nurture">("Warm");
  const [followUpDate, setFollowUpDate] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  const openEditor = (app: AdmissionApplication) => {
    setEditing(app);
    setCounselor(app.assignedCounselor);
    setStatus(app.status);
    setPriority(app.priority);
    setFollowUpDate(app.followUpDate ?? "");
    setInternalNotes(app.internalNotes ?? "");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateApplicationAdmin(editing.id, {
      assignedCounselor: counselor,
      status,
      priority,
      followUpDate,
      internalNotes,
    });
    setEditing(null);
  };

  return (
    <AdminShell
      title="Admission Applications"
      subtitle="Evaluate submitted profiling applications, assign counselors, set Hot/Warm/Nurture priority, and update timeline statuses."
    >
      {applications.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No admission applications submitted yet"
          description="Student admission profiling applications will appear here for counselor review and status updates."
        />
      ) : (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
              <tr>
                <th className="py-3.5 px-5">Reference #</th>
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-5">Stream &amp; Budget</th>
                <th className="py-3.5 px-5">Priority</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5">Counselor</th>
                <th className="py-3.5 px-5 text-right">Evaluate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-[#FAFCFF]">
                  <td className="py-4 px-5 font-bold text-[#0D5EF4] whitespace-nowrap">
                    {app.referenceNumber}
                  </td>
                  <td className="py-4 px-5 font-bold text-[#0B1C39]">
                    {app.studentName}
                  </td>
                  <td className="py-4 px-5 text-xs text-[#5C6B7F]">
                    <div className="font-semibold text-[#0B1C39]">
                      {app.stream}
                    </div>
                    <div>{app.annualFeeBudget}</div>
                  </td>
                  <td className="py-4 px-5">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        app.priority === "Hot"
                          ? "bg-rose-100 text-rose-800"
                          : app.priority === "Warm"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {app.priority}
                    </span>
                  </td>
                  <td className="py-4 px-5">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                      {app.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-xs font-semibold">
                    {app.assignedCounselor}
                  </td>
                  <td className="py-4 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(app)}
                      className="inline-flex items-center gap-1 text-xs font-bold bg-[#EFF7FF] text-[#0D5EF4] px-3.5 py-1.5 rounded-full"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Evaluate</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold text-[#0D5EF4]">
                  {editing.referenceNumber}
                </span>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  Official Evaluation — {editing.studentName}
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
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as "Hot" | "Warm" | "Nurture")
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <option value="Hot">Hot</option>
                  <option value="Warm">Warm</option>
                  <option value="Nurture">Nurture</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Application Status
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
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Internal Notes / Timeline Update Note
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
                Save Evaluation
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
