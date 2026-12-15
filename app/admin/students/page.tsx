"use client";

import React, { useState } from "react";
import { Eye, Search, UserCheck, Users, UserX, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { User } from "@/lib/types/platform";

export default function AdminStudentsPage() {
  const {
    students,
    toggleStudentActive,
    studentProfile,
    inquiries,
    results,
    orders,
  } = usePlatform();

  const [query, setQuery] = useState("");
  const [streamFilter, setStreamFilter] = useState("All");
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);

  const filtered = students.filter((s) => {
    const matchesStream =
      streamFilter === "All" || s.interestedStream === streamFilter;
    const q = query.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.mobile.includes(q);
    return matchesStream && matchesSearch;
  });

  return (
    <AdminShell
      title="Student Management"
      subtitle="Search registered students, filter by stream, inspect histories, and toggle account status."
    >
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email, or mobile..."
              className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
            />
          </div>

          <select
            value={streamFilter}
            onChange={(e) => setStreamFilter(e.target.value)}
            className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm font-semibold"
          >
            <option value="All">All Streams</option>
            <option value="Engineering">Engineering</option>
            <option value="Medical">Medical</option>
            <option value="Both">Both</option>
            <option value="Technical Certifications">
              Technical Certifications
            </option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              students.length === 0
                ? "No students registered yet"
                : "No students match your search or filter"
            }
            description={
              students.length === 0
                ? "Student accounts will appear here once registered."
                : "Try clearing the search query or selecting All Streams."
            }
          />
        ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
                <tr>
                  <th className="py-3.5 px-5">Student Name</th>
                  <th className="py-3.5 px-5">Email &amp; Mobile</th>
                  <th className="py-3.5 px-5">Stream</th>
                  <th className="py-3.5 px-5">Registered</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((stu) => (
                  <tr key={stu.id} className="hover:bg-[#FAFCFF]">
                    <td className="py-4 px-5 font-bold text-[#0B1C39]">
                      {stu.fullName}
                    </td>
                    <td className="py-4 px-5 text-xs text-[#5C6B7F]">
                      <div className="font-semibold text-[#0B1C39]">
                        {stu.email}
                      </div>
                      <div>{stu.mobile}</div>
                    </td>
                    <td className="py-4 px-5">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                        {stu.interestedStream}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-xs text-[#5C6B7F]">
                      {stu.createdAt}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          stu.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {stu.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(stu)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1.5 rounded-full"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStudentActive(stu.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1C39] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full"
                      >
                        {stu.isActive ? (
                          <>
                            <UserX className="w-3.5 h-3.5 text-rose-600" />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Activate</span>
                          </>
                        )}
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

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-[#0B1C39]">
                  {selectedStudent.fullName}
                </h3>
                <p className="text-xs text-[#5C6B7F]">
                  {selectedStudent.email} • {selectedStudent.mobile} • Stream:{" "}
                  {selectedStudent.interestedStream}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B1C39]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-4">
                <h4 className="font-bold text-[#0B1C39] mb-1">
                  Academic Profile
                </h4>
                <p>Board: {studentProfile.board || "—"}</p>
                <p>10th: {studentProfile.tenthPercentage || "—"}</p>
                <p>Domicile: {studentProfile.domicileState || "—"}</p>
              </div>
              <div className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-4">
                <h4 className="font-bold text-[#0B1C39] mb-1">
                  Orders &amp; Test History
                </h4>
                <p>
                  Orders:{" "}
                  {
                    orders.filter((o) => o.studentId === selectedStudent.id)
                      .length
                  }
                </p>
                <p>
                  Test Attempts:{" "}
                  {
                    results.filter((r) => r.studentId === selectedStudent.id)
                      .length
                  }
                </p>
                <p>
                  Cheating Flagged Attempts:{" "}
                  <span className="font-bold text-rose-600">
                    {
                      results.filter(
                        (r) =>
                          r.studentId === selectedStudent.id &&
                          r.status === "Cheating Detected"
                      ).length
                    }
                  </span>
                </p>
                <p>
                  Inquiries:{" "}
                  {
                    inquiries.filter((i) => i.studentId === selectedStudent.id)
                      .length
                  }
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
