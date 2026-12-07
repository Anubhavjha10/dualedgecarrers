"use client";

import React, { useState } from "react";
import { Edit3, Package, PackagePlus, Trash2, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { CourseMainCategory, CoursePackage } from "@/lib/types/platform";

export default function AdminPackagesPage() {
  const { packages, upsertPackage, deletePackage } = usePlatform();
  const [editing, setEditing] = useState<CoursePackage | null>(null);

  const openModal = (pkg?: CoursePackage) => {
    setEditing(
      pkg
        ? { ...pkg }
        : {
            id: `pkg-${Date.now()}`,
            title: "",
            category: "Engineering",
            description: "",
            includedCourseIds: [],
            includedTestIds: [],
            duration: "6 Months",
            originalPrice: 14999,
            discountedPrice: 9999,
            isFeatured: true,
            isPublished: true,
          }
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    upsertPackage(editing);
    setEditing(null);
  };

  return (
    <AdminShell
      title="Packages Management"
      subtitle="Create and manage integrated course + mock test bundle packages."
    >
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-sm text-[#5C6B7F]">
            Active Packages:{" "}
            <strong className="text-[#0B1C39]">{packages.length}</strong>
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
          >
            <PackagePlus className="w-4 h-4" />
            <span>Add Package</span>
          </button>
        </div>

        {packages.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No preparation packages created yet"
            description="Create integrated course and test series bundles to display on the Courses & Packages page."
            action={{ label: "Add Package", onClick: () => openModal() }}
          />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                    {pkg.category}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      pkg.isPublished
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {pkg.isPublished ? "Published" : "Draft"}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0B1C39]">{pkg.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#5C6B7F]">
                  {pkg.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-xl font-extrabold text-[#0B1C39]">
                    ₹{pkg.discountedPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="ml-2 text-xs text-slate-400 line-through">
                    ₹{pkg.originalPrice.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="space-x-2">
                  <button
                    type="button"
                    onClick={() => openModal(pkg)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1.5 rounded-full"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePackage(pkg.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-full"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold">Manage Package</h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Package Title *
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Category
                </label>
                <select
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      category: e.target.value as CourseMainCategory | "All",
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Medical">Medical</option>
                  <option value="Technical">Technical</option>
                  <option value="All">All</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Duration
                </label>
                <input
                  type="text"
                  value={editing.duration}
                  onChange={(e) =>
                    setEditing({ ...editing, duration: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Original Price (₹)
                </label>
                <input
                  type="number"
                  value={editing.originalPrice}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      originalPrice: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Discounted Price (₹)
                </label>
                <input
                  type="number"
                  value={editing.discountedPrice}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      discountedPrice: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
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
                Save Package
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
