"use client";

import React, { useState } from "react";
import { FileQuestion } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import TestPaperCard from "@/components/tests/TestPaperCard";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentTestPapersPage() {
  const { testPapers } = usePlatform();
  const [filter, setFilter] = useState<"All" | "Engineering" | "Medical">(
    "All"
  );

  const items = testPapers.filter(
    (t) =>
      t.isPublished &&
      !t.isArchived &&
      (filter === "All" || t.mainCategory === filter)
  );

  return (
    <StudentShell
      title="Test Papers"
      subtitle="Attempt free diagnostic mocks or purchase Engineering & Medical test papers."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {(["All", "Engineering", "Medical"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold ${
                  filter === cat
                    ? "bg-[#0D5EF4] text-white"
                    : "bg-white border border-slate-200 text-[#0B1C39]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#5C6B7F]">
            Showing {items.length} published test papers
          </span>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={FileQuestion}
            title="No test papers available right now"
            description="Published Engineering and Medical mock test papers will appear here once available."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((test) => (
              <TestPaperCard key={test.id} test={test} />
            ))}
          </div>
        )}
      </div>
    </StudentShell>
  );
}
