"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileQuestion,
  GraduationCap,
  MessageSquare,
  PlayCircle,
  Receipt,
} from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import EmptyState from "@/components/ui/EmptyState";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentDashboardPage() {
  const {
    applications,
    inquiries,
    enrolledCourseIds,
    testPapers,
    results,
    orders,
    isTestUnlocked,
    notifications,
  } = usePlatform();

  const publishedTests = useMemo(
    () => testPapers.filter((t) => t.isPublished && !t.isArchived),
    [testPapers]
  );

  const unlockedTestsCount = useMemo(
    () => publishedTests.filter((t) => isTestUnlocked(t)).length,
    [publishedTests, isTestUnlocked]
  );

  const pendingInquiriesCount = inquiries.filter(
    (i) =>
      i.currentStatus !== "Closed" &&
      i.currentStatus !== "Admission Guidance Completed"
  ).length;

  const paidOrdersCount = orders.filter(
    (o) => o.status === "Payment Successful"
  ).length;

  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;

  const avgScorePct =
    results.length > 0
      ? Math.round(
          results.reduce(
            (sum, r) => sum + (r.maxMarks > 0 ? (r.score / r.maxMarks) * 100 : 0),
            0
          ) / results.length
        )
      : 0;

  const avgAccuracyPct =
    results.length > 0
      ? Math.round(
          results.reduce((sum, r) => sum + (r.accuracyPercentage || 0), 0) /
            results.length
        )
      : 0;

  const totalCorrect = results.reduce((s, r) => s + r.correctCount, 0);
  const totalIncorrect = results.reduce((s, r) => s + r.incorrectCount, 0);
  const totalUnanswered = results.reduce((s, r) => s + r.unansweredCount, 0);
  const totalEvaluatedQs = Math.max(
    1,
    totalCorrect + totalIncorrect + totalUnanswered
  );

  const KPI_CARDS = [
    {
      label: "Unlocked Mock Tests",
      value: unlockedTestsCount,
      icon: FileQuestion,
      href: "/student/my-tests",
    },
    {
      label: "Tests Completed",
      value: results.length,
      icon: CheckCircle2,
      href: "/student/results",
    },
    {
      label: "Average Score",
      value: `${avgScorePct}%`,
      icon: Award,
      href: "/student/results",
    },
    {
      label: "Enrolled Courses",
      value: enrolledCourseIds.length,
      icon: BookOpen,
      href: "/student/courses",
    },
    {
      label: "Admission Applications",
      value: applications.length,
      icon: ClipboardList,
      href: "/student/applications",
    },
    {
      label: "Active Inquiries",
      value: pendingInquiriesCount,
      icon: MessageSquare,
      href: "/student/inquiries",
    },
    {
      label: "Verified Orders",
      value: paidOrdersCount,
      icon: Receipt,
      href: "/student/orders",
    },
    {
      label: "Unread Alerts",
      value: unreadNotifCount,
      icon: Bell,
      href: "/student/notifications",
    },
  ];

  const QUICK_ACTIONS = [
    {
      title: "Attempt Unlocked Tests",
      desc: "Start available free & purchased mock papers",
      href: "/student/my-tests",
      icon: PlayCircle,
    },
    {
      title: "Browse All Mock Tests",
      desc: "Explore new Engineering & Medical exams",
      href: "/student/test-papers",
      icon: FileQuestion,
    },
    {
      title: "Courses & Packages",
      desc: "Structured study programs & test series",
      href: "/student/courses",
      icon: BookOpen,
    },
    {
      title: "Submit Admission Profile",
      desc: "Apply for guided college counseling",
      href: "/student/apply",
      icon: FileCheck2,
    },
  ];

  const freeTestsCount = publishedTests.filter((t) => t.isFree).length;
  const completedAppsCount = applications.filter(
    (a) => a.status === "Admission Guidance Completed"
  ).length;

  return (
    <StudentShell
      title="Student Dashboard"
      subtitle="Overview of your mock tests, score analytics, courses, and admission milestones."
    >
      <div className="space-y-8">
        {/* KPI Grid (mirrors Admin Dashboard 4-col rhythm) */}
        <StaggerContainer
          staggerDelay={0.05}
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

        {/* Visual Progress & Analytics Cards (inspired by Admin Dashboard) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Test Performance Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Exam Performance &amp; Accuracy
              </h2>
              <span className="text-[11px] font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-0.5 rounded-full">
                {avgAccuracyPct}% Avg Accuracy
              </span>
            </div>

            {[
              {
                label: "Correct Answers",
                count: totalCorrect,
                total: totalEvaluatedQs,
                color: "#10B981",
              },
              {
                label: "Incorrect Answers",
                count: totalIncorrect,
                total: totalEvaluatedQs,
                color: "#EF4444",
              },
              {
                label: "Unanswered Questions",
                count: totalUnanswered,
                total: totalEvaluatedQs,
                color: "#94A3B8",
              },
            ].map((row) => {
              const pct =
                results.length > 0
                  ? Math.round((row.count / row.total) * 100)
                  : 0;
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
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart 2: Preparation & Access Overview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Catalog Access &amp; Application Progress
              </h2>
              <span className="text-[11px] font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-0.5 rounded-full">
                {publishedTests.length} Total Papers
              </span>
            </div>

            {[
              {
                label: "Unlocked Test Papers",
                count: unlockedTestsCount,
                total: Math.max(1, publishedTests.length),
                color: "#0D5EF4",
              },
              {
                label: "Free Sample Tests Available",
                count: freeTestsCount,
                total: Math.max(1, publishedTests.length),
                color: "#10B981",
              },
              {
                label: "Completed Counseling Applications",
                count: completedAppsCount,
                total: Math.max(1, applications.length),
                color: "#0891B2",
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
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions Row */}
        <div>
          <h2 className="text-base font-bold text-[#0B1C39] mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_ACTIONS.map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.title}
                  href={qa.href}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#0D5EF4] p-5 transition-all group shadow-xs"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EFF7FF] group-hover:bg-[#0D5EF4] text-[#0D5EF4] group-hover:text-white flex items-center justify-center mb-3 transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#0B1C39] group-hover:text-[#0D5EF4]">
                    {qa.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6B7F]">{qa.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Recent Activity + Latest Alerts (mirrors Admin bottom split) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Recent Activity
              </h2>
              <Link
                href="/student/results"
                className="text-xs font-bold text-[#0D5EF4] hover:underline"
              >
                All Results
              </Link>
            </div>

            <div className="mt-4 space-y-3.5">
              {applications.length === 0 && results.length === 0 ? (
                <EmptyState
                  compact
                  icon={ClipboardList}
                  title="No recent activity yet"
                  description="Attempt a mock test or submit an admission application to track your progress here."
                />
              ) : (
                <>
                  {results.slice(0, 3).map((res) => (
                    <div
                      key={res.id}
                      className="flex items-start gap-3.5 p-3.5 rounded-xl bg-[#FAFCFF] border border-slate-100"
                    >
                      <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#0B1C39] truncate">
                            {res.testTitle}
                          </p>
                          <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                            {res.score} / {res.maxMarks}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5C6B7F]">
                          Accuracy {res.accuracyPercentage}% • Submitted{" "}
                          {res.submittedAt}
                        </p>
                      </div>
                    </div>
                  ))}

                  {applications.slice(0, 2).map((app) => (
                    <div
                      key={app.id}
                      className="flex items-start gap-3.5 p-3.5 rounded-xl bg-[#FAFCFF] border border-slate-100"
                    >
                      <div className="w-9 h-9 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#0B1C39] truncate">
                            Application {app.referenceNumber} ({app.stream})
                          </p>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                            {app.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5C6B7F]">
                          Counselor: {app.assignedCounselor} • Updated{" "}
                          {app.lastUpdated}
                        </p>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Latest Alerts
              </h2>
              <Link
                href="/student/notifications"
                className="text-xs font-bold text-[#0D5EF4] hover:underline"
              >
                View All
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <EmptyState
                  compact
                  icon={Bell}
                  title="No notifications yet"
                  description="Exam schedules and admission updates will appear here."
                />
              ) : (
                notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className="p-3.5 rounded-xl bg-[#FAFCFF] border border-slate-100"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#0D5EF4]">
                      <span>{n.category}</span>
                      <span className="text-[#5C6B7F] flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {n.date}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#0B1C39]">
                      {n.title}
                    </p>
                    <p className="mt-1 text-xs text-[#5C6B7F] line-clamp-2">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
