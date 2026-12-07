"use client";

import React, { useState } from "react";
import { FolderPlus } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { CourseMainCategory } from "@/lib/types/platform";

export default function AdminCourseCategoriesPage() {
  const { courseSubCategories, addCourseSubCategory } = usePlatform();
  const [selectedMain, setSelectedMain] =
    useState<CourseMainCategory>("Engineering");
  const [newName, setNewName] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addCourseSubCategory(selectedMain, newName);
    setNewName("");
  };

  return (
    <AdminShell
      title="Course Categories"
      subtitle="Manage Engineering, Medical, and Technical sub-categories available across the catalog."
    >
      <div className="space-y-6">
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
        >
          <div className="sm:w-52">
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Main Vertical
            </label>
            <select
              value={selectedMain}
              onChange={(e) =>
                setSelectedMain(e.target.value as CourseMainCategory)
              }
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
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
              placeholder="e.g., CUET Engineering, AIIMS Mock Track..."
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(["Engineering", "Medical", "Technical"] as const).map((cat) => (
            <div
              key={cat}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
            >
              <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
                {cat} Categories ({courseSubCategories[cat].length})
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {courseSubCategories[cat].length === 0 ? (
                  <p className="text-xs text-[#5C6B7F]">
                    No sub-categories added yet.
                  </p>
                ) : (
                  courseSubCategories[cat].map((sub) => (
                    <span
                      key={sub}
                      className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]"
                    >
                      {sub}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
