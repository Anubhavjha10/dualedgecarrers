"use client";

import React from "react";
import Link from "next/link";
import { FileQuestion, Lock, PlayCircle } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import TestPaperCard from "@/components/tests/TestPaperCard";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentMyTestsPage() {
  const { testPapers, isTestUnlocked, orders } = usePlatform();

  const unlockedTests = testPapers.filter(
    (t) => t.isPublished && isTestUnlocked(t)
  );
  const pendingOrders = orders.filter((o) => o.status === "Pending");

  return (
    <StudentShell
      title="My Purchased & Unlocked Tests"
      subtitle="Free sample mock tests and tests unlocked after verified Razorpay payment."
    >
      <div className="space-y-6">
        {pendingOrders.length > 0 && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                You have <strong>{pendingOrders.length}</strong> pending demo
                order(s). Paid test papers remain locked until backend Razorpay
                payment verification is completed.
              </span>
            </div>
            <Link
              href="/student/orders"
              className="font-bold text-amber-900 underline"
            >
              View Orders
            </Link>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-[#0B1C39]">
              Ready to Attempt ({unlockedTests.length})
            </h2>
            <Link
              href="/student/test-papers"
              className="text-xs font-bold text-[#0D5EF4] hover:underline inline-flex items-center gap-1"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Browse More Tests</span>
            </Link>
          </div>

          {unlockedTests.length === 0 ? (
            <EmptyState
              compact
              icon={FileQuestion}
              title="No unlocked test papers available yet"
              description="Free sample mock tests and paid test papers unlocked after checkout will appear here."
              action={{ label: "Browse Test Papers", href: "/student/test-papers" }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {unlockedTests.map((test) => (
                <TestPaperCard key={test.id} test={test} />
              ))}
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
