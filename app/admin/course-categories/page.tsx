"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderPlus,
  FolderTree,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { CourseMainCategory } from "@/lib/types/platform";

export default function AdminCourseCategoriesPage() {
  const {
    courses,
    courseSubCategories,
    addCourseSubCategory,
    deleteCourseSubCategory,
  } = usePlatform();

  const [selectedMain, setSelectedMain] =
    useState<CourseMainCategory>("Engineering");
  const [newName, setNewName] = useState("");
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const courseCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of courses) {
      const k = `${c.category}::${c.subCategory.trim().toLowerCase()}`;
      counts[k] = (counts[k] || 0) + 1;
    }
    return counts;
  }, [courses]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    addCourseSubCategory(selectedMain, trimmed);
    setBanner({
      type: "success",
      text: `Added "${trimmed}" under ${selectedMain}.`,
    });
    setNewName("");
  };

  const handleDelete = async (main: CourseMainCategory, sub: string) => {
    const key = `${main}::${sub}`;
    setDeletingKey(key);
    setBanner(null);
    try {
      await deleteCourseSubCategory(main, sub);
      setConfirmKey(null);
      setBanner({
        type: "success",
        text: `Removed "${sub}" from ${main} categories.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : `Unable to delete "${sub}". It may be referenced by existing courses.`,
      });
    } finally {
      setDeletingKey(null);
    }
  };

  const totalCount =
    courseSubCategories.Engineering.length +
    courseSubCategories.Medical.length +
    courseSubCategories.Technical.length;

  return (
    <AdminShell
      title="Course Categories"
      subtitle="Add, organize, and remove Engineering, Medical, and Technical sub-categories across courses and tests."
    >
      <div className="space-y-6">
        {/* Top Bar + Quick Link */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#5C6B7F]">
            Total Sub-Categories:{" "}
            <strong className="text-[#0B1C39]">{totalCount}</strong>
          </p>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-4 py-2 rounded-full transition-colors"
          >
            <span>Go to Courses Management</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Add Sub-Category Form */}
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
        >
          <div className="sm:w-52">
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Category
            </label>
            <select
              value={selectedMain}
              onChange={(e) =>
                setSelectedMain(e.target.value as CourseMainCategory)
              }
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-[#0B1C39]"
            >
              <option value="Engineering">Engineering</option>
              <option value="Medical">Medical</option>
              <option value="Technical">Technical</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              New Sub-Category Name
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., JEE Main, NEET UG, CUET Engineering, Java Full Stack..."
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Add Sub-Category</span>
          </button>
        </form>

        {banner && (
          <div
            className={`rounded-2xl border px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              banner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <div className="flex items-center gap-2">
              {banner.type === "error" ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="p-1 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {totalCount === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No course sub-categories created yet"
            description="Add your first Engineering, Medical, or Technical sub-category above to organize courses and test papers."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(["Engineering", "Medical", "Technical"] as const).map((cat) => (
              <div
                key={cat}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h2 className="text-base font-bold text-[#0B1C39]">
                    {cat}
                  </h2>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                    {courseSubCategories[cat].length}
                  </span>
                </div>

                <div className="mt-4 space-y-2 flex-1">
                  {courseSubCategories[cat].length === 0 ? (
                    <p className="text-xs text-[#5C6B7F] py-4 text-center">
                      No sub-categories in {cat} yet.
                    </p>
                  ) : (
                    courseSubCategories[cat].map((sub) => {
                      const key = `${cat}::${sub}`;
                      const usedCount =
                        courseCounts[`${cat}::${sub.toLowerCase()}`] || 0;
                      const isConfirming = confirmKey === key;
                      const isDeleting = deletingKey === key;

                      return (
                        <div
                          key={sub}
                          className="rounded-xl border border-slate-200/80 bg-[#FAFCFF] px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="block text-sm font-semibold text-[#0B1C39] truncate">
                              {sub}
                            </span>
                            <span className="block text-[11px] text-[#5C6B7F]">
                              {usedCount} course(s)
                            </span>
                          </div>

                          {isConfirming ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => void handleDelete(cat, sub)}
                                className="px-2.5 py-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold disabled:opacity-60"
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  "Confirm"
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmKey(null)}
                                className="px-2 py-1 rounded-full bg-slate-200 text-[#0B1C39] text-[11px] font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmKey(key)}
                              title={`Delete ${sub}`}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
