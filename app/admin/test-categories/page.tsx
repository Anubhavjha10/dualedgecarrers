"use client";

import React, { useState } from "react";
import { FolderPlus } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function AdminTestCategoriesPage() {
  const { testCategories, addTestCategory } = usePlatform();
  const [mainGroup, setMainGroup] = useState<
    "Engineering" | "Medical" | "Other"
  >("Engineering");
  const [name, setName] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addTestCategory(mainGroup, name);
    setName("");
  };

  return (
    <AdminShell
      title="Test Categories"
      subtitle="Configure exam categories for Engineering, Medical, and Other Competitive Exams."
    >
      <div className="space-y-6">
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
        >
          <div className="sm:w-48">
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Exam Group
            </label>
            <select
              value={mainGroup}
              onChange={(e) =>
                setMainGroup(
                  e.target.value as "Engineering" | "Medical" | "Other"
                )
              }
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="Engineering">Engineering</option>
              <option value="Medical">Medical</option>
              <option value="Other">Other Competitive</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              New Examination Category
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., IAT IISER Mock Tests, CUET Domain Tests..."
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Add Exam Category</span>
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(["Engineering", "Medical", "Other"] as const).map((grp) => (
            <div
              key={grp}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm"
            >
              <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
                {grp} ({testCategories[grp].length})
              </h2>
              <div className="mt-4 space-y-2 text-sm">
                {testCategories[grp].length === 0 ? (
                  <p className="text-xs text-[#5C6B7F]">
                    No test categories added yet.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {testCategories[grp].map((cat) => (
                      <li
                        key={cat}
                        className="px-3 py-2 rounded-xl bg-[#FAFCFF] border border-slate-100 font-semibold text-[#0B1C39]"
                      >
                        {cat}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
