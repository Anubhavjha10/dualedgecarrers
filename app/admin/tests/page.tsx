"use client";

import React, { useState } from "react";
import { Edit3, FileQuestion, Plus, Trash2, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { TestDifficulty, TestPaper } from "@/lib/types/platform";

export default function AdminTestPapersPage() {
  const {
    testPapers,
    testCategories,
    questions,
    upsertTestPaper,
    deleteTestPaper,
  } = usePlatform();

  const [editing, setEditing] = useState<TestPaper | null>(null);

  const openModal = (paper?: TestPaper) => {
    setEditing(
      paper
        ? { ...paper }
        : {
            id: `tst-${Date.now()}`,
            slug: "",
            title: "",
            mainCategory: "Engineering",
            examCategory: testCategories.Engineering[0] ?? "JEE Main",
            examYear: "2026",
            subject: "Physics, Chemistry & Mathematics",
            totalQuestions: 4,
            maxMarks: 16,
            durationMinutes: 15,
            difficulty: "Moderate",
            price: 199,
            isFree: false,
            isPublished: true,
            isFeatured: false,
            instructions: [
              "Marking scheme: +4 correct, -1 incorrect.",
              "Solutions are unlocked after submission.",
            ],
            questionIds: questions.slice(0, 4).map((q) => q.id),
          }
    );
  };

  const toggleQuestionAttachment = (qid: string) => {
    if (!editing) return;
    const exists = editing.questionIds.includes(qid);
    const nextIds = exists
      ? editing.questionIds.filter((id) => id !== qid)
      : [...editing.questionIds, qid];
    setEditing({
      ...editing,
      questionIds: nextIds,
      totalQuestions: nextIds.length,
      maxMarks: nextIds.length * 4,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const slug =
      editing.slug.trim() ||
      editing.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    upsertTestPaper({
      ...editing,
      slug,
      price: editing.isFree ? 0 : editing.price,
    });
    setEditing(null);
  };

  return (
    <AdminShell
      title="Test Papers Management"
      subtitle="Create, edit, publish/unpublish, price as Free or Paid, and attach questions from Question Bank."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#5C6B7F]">
            Total Test Papers:{" "}
            <strong className="text-[#0B1C39]">{testPapers.length}</strong>
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
          >
            <Plus className="w-4 h-4" />
            <span>Create Test Paper</span>
          </button>
        </div>

        {testPapers.length === 0 ? (
          <EmptyState
            icon={FileQuestion}
            title="No test papers created yet"
            description="Create a free diagnostic test or paid mock test paper and attach questions from the Question Bank."
            action={{ label: "Create Test Paper", onClick: () => openModal() }}
          />
        ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
                <tr>
                  <th className="py-3.5 px-5">Test Title</th>
                  <th className="py-3.5 px-5">Exam Category</th>
                  <th className="py-3.5 px-5">Specs</th>
                  <th className="py-3.5 px-5">Pricing</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {testPapers.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FAFCFF]">
                    <td className="py-4 px-5 font-bold text-[#0B1C39] max-w-xs">
                      {t.title}
                    </td>
                    <td className="py-4 px-5 text-xs">
                      <div className="font-bold text-[#0D5EF4]">
                        {t.mainCategory}
                      </div>
                      <div className="text-[#5C6B7F]">{t.examCategory}</div>
                    </td>
                    <td className="py-4 px-5 text-xs text-[#5C6B7F]">
                      {t.totalQuestions} Qs • {t.maxMarks} Marks •{" "}
                      {t.durationMinutes}m
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          t.isFree
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {t.isFree ? "Free" : `₹${t.price}`}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <button
                        type="button"
                        onClick={() =>
                          upsertTestPaper({ ...t, isPublished: !t.isPublished })
                        }
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          t.isPublished
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {t.isPublished ? "Published" : "Unpublished"}
                      </button>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openModal(t)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1.5 rounded-full"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTestPaper(t.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-full"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold">Configure Test Paper</h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Test Title *
                </label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) =>
                    setEditing({ ...editing, title: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Main Stream
                </label>
                <select
                  value={editing.mainCategory}
                  onChange={(e) => {
                    const mc = e.target.value as
                      | "Engineering"
                      | "Medical"
                      | "Other";
                    setEditing({
                      ...editing,
                      mainCategory: mc,
                      examCategory: testCategories[mc]?.[0] ?? "",
                    });
                  }}
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Medical">Medical</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Exam Category
                </label>
                <select
                  value={editing.examCategory}
                  onChange={(e) =>
                    setEditing({ ...editing, examCategory: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  {(testCategories[editing.mainCategory] || []).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Exam Year
                </label>
                <input
                  type="text"
                  value={editing.examYear}
                  onChange={(e) =>
                    setEditing({ ...editing, examYear: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  value={editing.durationMinutes}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      durationMinutes: Number(e.target.value) || 10,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Difficulty
                </label>
                <select
                  value={editing.difficulty}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      difficulty: e.target.value as TestDifficulty,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <option value="Easy">Easy</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Price (₹)
                </label>
                <input
                  type="number"
                  disabled={editing.isFree}
                  value={editing.isFree ? 0 : editing.price}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      price: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 text-sm font-semibold">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isFree}
                  onChange={(e) =>
                    setEditing({ ...editing, isFree: e.target.checked })
                  }
                  className="accent-[#0D5EF4]"
                />
                <span>Mark as Free Sample Test</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isPublished}
                  onChange={(e) =>
                    setEditing({ ...editing, isPublished: e.target.checked })
                  }
                  className="accent-[#0D5EF4]"
                />
                <span>Published</span>
              </label>
            </div>

            {/* Attach Questions */}
            <div>
              <span className="block text-xs font-bold text-[#5C6B7F] mb-2">
                Attach Questions from Question Bank ({editing.questionIds.length}{" "}
                selected)
              </span>
              <div className="max-h-44 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-3 bg-[#FAFCFF]">
                {questions.length === 0 ? (
                  <p className="text-xs text-[#5C6B7F] py-2 text-center">
                    No questions in the Question Bank yet. Add MCQs under Question
                    Bank first.
                  </p>
                ) : (
                  questions.map((q) => (
                    <label
                      key={q.id}
                      className="flex items-start gap-2.5 text-xs cursor-pointer py-1"
                    >
                      <input
                        type="checkbox"
                        checked={editing.questionIds.includes(q.id)}
                        onChange={() => toggleQuestionAttachment(q.id)}
                        className="mt-0.5 accent-[#0D5EF4]"
                      />
                      <span>
                        <strong className="text-[#0D5EF4]">[{q.subject}]</strong>{" "}
                        {q.questionText}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2 rounded-full bg-slate-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#0D5EF4] text-white text-xs font-bold"
              >
                Save Test Paper
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
