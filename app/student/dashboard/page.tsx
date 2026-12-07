"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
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

  const pendingInquiriesCount = inquiries.filter(
    (i) => i.currentStatus !== "Closed" && i.currentStatus !== "Admission Guidance Completed"
  ).length;

  const unlockedTestsCount = testPapers.filter(
    (t) => t.isPublished && isTestUnlocked(t)
  ).length;

  const avgScorePct =
    results.length > 0
      ? Math.round(
          results.reduce(
            (sum, r) => sum + (r.maxMarks > 0 ? (r.score / r.maxMarks) * 100 : 0),
            0
          ) / results.length
        )
      : 0;

  const SUMMARY_CARDS = [
    {
      label: "Total Admission Applications",
      value: applications.length,
      icon: ClipboardList,
      href: "/student/applications",
    },
    {
      label: "Pending Inquiries",
      value: pendingInquiriesCount,
      icon: MessageSquare,
      href: "/student/inquiries",
    },
    {
      label: "Enrolled Courses",
      value: enrolledCourseIds.length,
      icon: BookOpen,
      href: "/student/courses",
    },
    {
      label: "Accessible Test Papers",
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
      label: "Average Test Score",
      value: `${avgScorePct}%`,
      icon: Award,
      href: "/student/results",
    },
  ];

  const QUICK_ACTIONS = [
    {
      title: "Apply for Admission",
      desc: "Submit a new prefilled admission profile",
      href: "/student/apply",
      icon: FileCheck2,
    },
    {
      title: "Explore Courses",
      desc: "Browse JEE, NEET & Technical tracks",
      href: "/student/courses",
      icon: BookOpen,
    },
    {
      title: "Browse Test Papers",
      desc: "Free diagnostic & exam mock papers",
      href: "/student/test-papers",
      icon: FileQuestion,
    },
    {
      title: "Continue Test Preparation",
      desc: "Resume unlocked mock tests & review scores",
      href: "/student/my-tests",
      icon: PlayCircle,
    },
  ];

  return (
    <StudentShell
      title="Student Dashboard"
      subtitle="Overview of your DualEdge Careers admissions, courses, test papers, and performance."
    >
      <div className="space-y-8">
        {/* Workspace Notice */}
        <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] px-4 py-3 text-xs sm:text-sm text-[#0B1C39] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Student Portal:</strong> Track your live admission
            applications, inquiries, course enrollments, test attempts, and orders
            here.
          </span>
          <Link
            href="/student/orders"
            className="font-bold text-[#0D5EF4] hover:underline"
          >
            {orders.length} Order(s) in History →
          </Link>
        </div>

        {/* 6 Summary Cards */}
        <StaggerContainer
          staggerDelay={0.08}
          immediate
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          {SUMMARY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <StaggerItem key={card.label}>
                <Link
                  href={card.href}
                  className="theme-card rounded-2xl p-5 flex items-center justify-between gap-4 h-full"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#5C6B7F]">
                      {card.label}
                    </p>
                    <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0B1C39]">
                      {card.value}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {/* Quick Actions */}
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
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#0D5EF4] p-5 transition-all group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0D5EF4] text-white flex items-center justify-center mb-3">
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

        {/* Recent Activity + Notifications */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#0B1C39]">
                Recent Activity
              </h2>
              <Link
                href="/student/applications"
                className="text-xs font-bold text-[#0D5EF4] hover:underline"
              >
                View Applications
              </Link>
            </div>

            <div className="mt-4 space-y-4">
              {applications.length === 0 && results.length === 0 ? (
                <EmptyState
                  compact
                  icon={ClipboardList}
                  title="No recent activity yet"
                  description="Submit an admission profiling application or attempt a mock test to see your activity here."
                />
              ) : (
                <>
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
                          <p className="text-sm font-bold text-[#0B1C39]">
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

                  {results.slice(0, 2).map((res) => (
                    <div
                      key={res.id}
                      className="flex items-start gap-3.5 p-3.5 rounded-xl bg-[#FAFCFF] border border-slate-100"
                    >
                      <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#0B1C39]">
                            {res.testTitle}
                          </p>
                          <span className="text-xs font-extrabold text-emerald-700">
                            {res.score} / {res.maxMarks}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5C6B7F]">
                          Accuracy {res.accuracyPercentage}% • Attempted{" "}
                          {res.submittedAt}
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
                All Alerts
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <EmptyState
                  compact
                  icon={Bell}
                  title="No alerts yet"
                  description="Exam deadlines and counseling updates will appear here."
                />
              ) : (
                notifications.slice(0, 3).map((n) => (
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
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link
                href="/student/test-papers"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5EF4] hover:underline"
              >
                <span>Take a Free Sample Mock Test</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
