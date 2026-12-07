"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  ClipboardList,
  FileQuestion,
  IndianRupee,
  Info,
  MessageSquare,
  Receipt,
  ShoppingBag,
  Users,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function AdminDashboardPage() {
  const {
    students,
    inquiries,
    applications,
    courses,
    testPapers,
    orders,
  } = usePlatform();

  const pendingApps = applications.filter(
    (a) => a.status === "Submitted" || a.status === "Under Review"
  ).length;
  const activeCourses = courses.filter((c) => c.isPublished && !c.isArchived).length;
  const verifiedRevenue = orders
    .filter((o) => o.status === "Payment Successful" && o.payment.verifiedByBackend)
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const KPI_CARDS = [
    {
      label: "Total Registered Students",
      value: students.length,
      icon: Users,
      href: "/admin/students",
    },
    {
      label: "Total Admission Inquiries",
      value: inquiries.length,
      icon: MessageSquare,
      href: "/admin/inquiries",
    },
    {
      label: "Pending Applications",
      value: pendingApps,
      icon: ClipboardList,
      href: "/admin/applications",
    },
    {
      label: "Active Courses",
      value: activeCourses,
      icon: BookOpen,
      href: "/admin/courses",
    },
    {
      label: "Total Test Papers",
      value: testPapers.length,
      icon: FileQuestion,
      href: "/admin/tests",
    },
    {
      label: "Total Orders",
      value: orders.length,
      icon: ShoppingBag,
      href: "/admin/orders",
    },
    {
      label: "Verified Revenue (Live)",
      value: `₹${verifiedRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee,
      href: "/admin/orders",
    },
  ];

  // Stream distribution computed directly from live courses/inquiries
  const engCourses = courses.filter((c) => c.category === "Engineering").length;
  const medCourses = courses.filter((c) => c.category === "Medical").length;
  const techCourses = courses.filter((c) => c.category === "Technical").length;
  const totalCourseCount = Math.max(1, courses.length);

  const engInq = inquiries.filter((i) => i.applicationType === "Engineering").length;
  const medInq = inquiries.filter((i) => i.applicationType === "Medical").length;
  const techInq = inquiries.filter((i) => i.applicationType === "Technical").length;
  const totalInqCount = Math.max(1, inquiries.length);

  return (
    <AdminShell
      title="Admin Dashboard"
      subtitle="Overview of students, admission inquiries, courses, test papers, and orders."
    >
      <div className="space-y-8">
        {/* Workspace Notice Banner */}
        <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] px-5 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-[#0B1C39]">
          <Info className="w-5 h-5 text-[#0D5EF4] shrink-0 mt-0.5" />
          <span>
            <strong>Admin Control Center:</strong> Metrics and charts reflect
            live records and session updates. When a module has no records yet,
            counts start at 0 until data is added or synced from the backend.
          </span>
        </div>

        {/* KPI Cards */}
        <StaggerContainer
          staggerDelay={0.07}
          immediate
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {KPI_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <StaggerItem key={card.label}>
                <Link
                  href={card.href}
                  className="theme-card rounded-2xl p-5 flex items-center justify-between gap-3 h-full"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#5C6B7F]">
                      {card.label}
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-[#0B1C39]">
                      {card.value}
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {/* 4 Analytics Charts (Clearly labeled Demo / Session Data) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Student Registrations by Stream */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Student Registrations by Stream
              </h2>
              <span className="text-[11px] font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-0.5 rounded-full">
                {students.length} Total
              </span>
            </div>
            {(["Engineering", "Medical", "Both", "Technical Certifications"] as const).map(
              (stream) => {
                const count = students.filter(
                  (s) => s.interestedStream === stream
                ).length;
                const pct = Math.round((count / Math.max(1, students.length)) * 100);
                return (
                  <div key={stream}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>{stream}</span>
                      <span>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#EFF4FA] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0D5EF4] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>

          {/* Chart 2: Admission Inquiries Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Admission Inquiries by Vertical
              </h2>
              <span className="text-[11px] font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-0.5 rounded-full">
                {inquiries.length} Total
              </span>
            </div>
            {[
              { label: "Engineering Admissions", count: engInq, color: "#0D5EF4" },
              { label: "Medical Admissions", count: medInq, color: "#0891B2" },
              { label: "Technical Certifications", count: techInq, color: "#1E3A8A" },
            ].map((row) => {
              const pct = Math.round((row.count / totalInqCount) * 100);
              return (
                <div key={row.label}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>{row.label}</span>
                    <span>
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#EFF4FA] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart 3: Test Papers Distribution (Free vs Paid) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Test Papers &amp; Orders Summary
              </h2>
              <span className="text-[11px] font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-0.5 rounded-full">
                {testPapers.length} Papers
              </span>
            </div>
            {[
              {
                label: "Free Sample Tests",
                count: testPapers.filter((t) => t.isFree).length,
                total: Math.max(1, testPapers.length),
                color: "#10B981",
              },
              {
                label: "Paid Test Papers",
                count: testPapers.filter((t) => !t.isFree).length,
                total: Math.max(1, testPapers.length),
                color: "#0D5EF4",
              },
              {
                label: "Pending Orders",
                count: orders.filter((o) => o.status === "Pending").length,
                total: Math.max(1, orders.length),
                color: "#F59E0B",
              },
            ].map((row) => {
              const pct = Math.round((row.count / row.total) * 100);
              return (
                <div key={row.label}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>{row.label}</span>
                    <span>
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#EFF4FA] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart 4: Course Catalog Distribution */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Course Catalog Distribution
              </h2>
              <span className="text-[11px] font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-0.5 rounded-full">
                {courses.length} Courses
              </span>
            </div>
            {[
              { label: "Engineering", count: engCourses, color: "#0D5EF4" },
              { label: "Medical", count: medCourses, color: "#0891B2" },
              { label: "Technical", count: techCourses, color: "#6366F1" },
            ].map((row) => {
              const pct = Math.round((row.count / totalCourseCount) * 100);
              return (
                <div key={row.label}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>{row.label}</span>
                    <span>
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#EFF4FA] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#0D5EF4]" />
              <span>Recent Orders</span>
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-[#0D5EF4] hover:underline"
            >
              Manage Orders →
            </Link>
          </div>
          {orders.length === 0 ? (
            <EmptyState
              compact
              icon={Receipt}
              title="No orders recorded yet"
              description="Student course and test series orders will appear here after checkout."
              className="border-0 rounded-none"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
                  <tr>
                    <th className="py-3 px-5">Order ID</th>
                    <th className="py-3 px-5">Student</th>
                    <th className="py-3 px-5">Items</th>
                    <th className="py-3 px-5">Amount</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.slice(0, 5).map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3.5 px-5 font-bold text-[#0D5EF4]">
                        {ord.id}
                      </td>
                      <td className="py-3.5 px-5 font-semibold">
                        {ord.studentName}
                      </td>
                      <td className="py-3.5 px-5 text-[#5C6B7F]">
                        {ord.items.map((i) => i.title).join(", ")}
                      </td>
                      <td className="py-3.5 px-5 font-bold">
                        ₹{ord.totalAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                          {ord.status}
                        </span>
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
