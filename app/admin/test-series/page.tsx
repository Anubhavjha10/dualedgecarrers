"use client";

import React, { useState } from "react";
import { Edit3, FileCheck2, Plus, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { TestSeriesBundle } from "@/lib/types/platform";

export default function AdminTestSeriesPage() {
  const { testSeries, testPapers, upsertTestSeries } = usePlatform();
  const [editing, setEditing] = useState<TestSeriesBundle | null>(null);

  const openModal = (bundle?: TestSeriesBundle) => {
    setEditing(
      bundle
        ? { ...bundle }
        : {
            id: `ts-${Date.now()}`,
            title: "",
            category: "Engineering",
            description: "",
            testPaperIds: [],
            originalPrice: 999,
            discountedPrice: 599,
            isPublished: true,
          }
    );
  };

  const togglePaper = (id: string) => {
    if (!editing) return;
    const exists = editing.testPaperIds.includes(id);
    setEditing({
      ...editing,
      testPaperIds: exists
        ? editing.testPaperIds.filter((p) => p !== id)
        : [...editing.testPaperIds, id],
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    upsertTestSeries(editing);
    setEditing(null);
  };

  return (
    <AdminShell
      title="Test Series Bundles"
      subtitle="Bundle multiple Engineering or Medical test papers into discounted test series."
    >
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-sm text-[#5C6B7F]">
            Active Bundles:{" "}
            <strong className="text-[#0B1C39]">{testSeries.length}</strong>
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
          >
            <Plus className="w-4 h-4" />
            <span>Create Test Series</span>
          </button>
        </div>

        {testSeries.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No test series bundles created yet"
            description="Bundle multiple Engineering or Medical test papers into discounted test series packages."
            action={{ label: "Create Test Series", onClick: () => openModal() }}
          />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {testSeries.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                  {b.category}
                </span>
                <button
                  type="button"
                  onClick={() => openModal(b)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>
              <h3 className="text-lg font-bold text-[#0B1C39]">{b.title}</h3>
              <p className="text-xs text-[#5C6B7F]">{b.description}</p>
              <div className="pt-3 border-t border-slate-100 flex justify-between text-sm font-bold">
                <span>{b.testPaperIds.length} Test Papers</span>
                <span>
                  ₹{b.discountedPrice}{" "}
                  <span className="text-xs text-slate-400 line-through font-normal">
                    ₹{b.originalPrice}
                  </span>
                </span>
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
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold">Configure Test Series</h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Bundle Title"
              value={editing.title}
              onChange={(e) =>
                setEditing({ ...editing, title: e.target.value })
              }
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as "Engineering" | "Medical",
                  })
                }
                className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Engineering">Engineering</option>
                <option value="Medical">Medical</option>
              </select>
              <input
                type="number"
                placeholder="Original ₹"
                value={editing.originalPrice}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    originalPrice: Number(e.target.value) || 0,
                  })
                }
                className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Discounted ₹"
                value={editing.discountedPrice}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    discountedPrice: Number(e.target.value) || 0,
                  })
                }
                className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Description"
              value={editing.description}
              onChange={(e) =>
                setEditing({ ...editing, description: e.target.value })
              }
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm"
            />
            <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-3 space-y-1.5 bg-[#FAFCFF]">
              {testPapers.length === 0 ? (
                <p className="text-xs text-[#5C6B7F] py-2 text-center">
                  No test papers created yet.
                </p>
              ) : (
                testPapers.map((tp) => (
                  <label
                    key={tp.id}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={editing.testPaperIds.includes(tp.id)}
                      onChange={() => togglePaper(tp.id)}
                      className="accent-[#0D5EF4]"
                    />
                    <span>{tp.title}</span>
                  </label>
                ))
              )}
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
                Save Series
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
