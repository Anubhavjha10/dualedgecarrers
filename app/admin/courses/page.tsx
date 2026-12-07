"use client";

import React, { useState } from "react";
import { BookOpen, Edit3, Plus, Star, Trash2, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { Course, CourseMainCategory } from "@/lib/types/platform";

const THUMBNAILS = [
  "/images/engineering-lab.jpg",
  "/images/medical-prep.jpg",
  "/images/tech-coding.jpg",
  "/images/students-study.jpg",
  "/images/about-guidance.jpg",
  "/images/hero-counseling.jpg",
];

function createEmptyCourse(): Course {
  return {
    id: `crs-${Date.now()}`,
    slug: "",
    title: "",
    category: "Engineering",
    subCategory: "JEE Main",
    shortDescription: "",
    overview: "",
    thumbnail: "/images/engineering-lab.jpg",
    duration: "4 Months",
    includedSubjects: ["Physics", "Chemistry", "Mathematics"],
    syllabus: ["Module 1: Core Concepts", "Module 2: Mock Practice"],
    learningOutcomes: ["Exam-oriented speed and conceptual clarity"],
    testPapersCount: 10,
    originalPrice: 9999,
    discountedPrice: 5999,
    isFeatured: false,
    isPublished: true,
  };
}

export default function AdminCoursesPage() {
  const { courses, courseSubCategories, upsertCourse, deleteCourse } =
    usePlatform();

  const [editing, setEditing] = useState<Course | null>(null);
  const [subjectsText, setSubjectsText] = useState("");
  const [syllabusText, setSyllabusText] = useState("");

  const openModal = (course?: Course) => {
    const target = course ? { ...course } : createEmptyCourse();
    setEditing(target);
    setSubjectsText(target.includedSubjects.join(", "));
    setSyllabusText(target.syllabus.join("\n"));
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

    upsertCourse({
      ...editing,
      slug,
      includedSubjects: subjectsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      syllabus: syllabusText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditing(null);
  };

  return (
    <AdminShell
      title="Courses Management"
      subtitle="Create, edit, feature, publish/unpublish, or remove unlimited courses."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#5C6B7F]">
            Total Courses:{" "}
            <strong className="text-[#0B1C39]">{courses.length}</strong> (changes
            reflect live on /courses)
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Course</span>
          </button>
        </div>

        {courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No courses created yet"
            description="Add your first Engineering, Medical, or Technical course to list it on the public catalog."
            action={{ label: "Add New Course", onClick: () => openModal() }}
          />
        ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
                <tr>
                  <th className="py-3.5 px-5">Course Title</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Duration &amp; Tests</th>
                  <th className="py-3.5 px-5">Pricing</th>
                  <th className="py-3.5 px-5">Flags</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAFCFF]">
                    <td className="py-4 px-5 font-bold text-[#0B1C39] max-w-xs">
                      {c.title}
                    </td>
                    <td className="py-4 px-5 text-xs">
                      <span className="font-bold text-[#0D5EF4] block">
                        {c.category}
                      </span>
                      <span className="text-[#5C6B7F]">{c.subCategory}</span>
                    </td>
                    <td className="py-4 px-5 text-xs text-[#5C6B7F]">
                      <div>{c.duration}</div>
                      <div>{c.testPapersCount} Tests</div>
                    </td>
                    <td className="py-4 px-5 text-xs">
                      <div className="font-extrabold text-[#0B1C39]">
                        ₹{c.discountedPrice.toLocaleString("en-IN")}
                      </div>
                      <div className="text-slate-400 line-through">
                        ₹{c.originalPrice.toLocaleString("en-IN")}
                      </div>
                    </td>
                    <td className="py-4 px-5 space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          upsertCourse({ ...c, isPublished: !c.isPublished })
                        }
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          c.isPublished
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {c.isPublished ? "Published" : "Draft"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          upsertCourse({ ...c, isFeatured: !c.isFeatured })
                        }
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          c.isFeatured
                            ? "bg-amber-100 text-amber-900"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        <span>Featured</span>
                      </button>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openModal(c)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1.5 rounded-full"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCourse(c.id)}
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

      {/* Add / Edit Course Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-[#0B1C39]">
                {courses.some((c) => c.id === editing.id)
                  ? "Edit Course"
                  : "Create New Course"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Course Title *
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
                  Main Category
                </label>
                <select
                  value={editing.category}
                  onChange={(e) => {
                    const cat = e.target.value as CourseMainCategory;
                    setEditing({
                      ...editing,
                      category: cat,
                      subCategory: courseSubCategories[cat]?.[0] ?? "",
                    });
                  }}
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Medical">Medical</option>
                  <option value="Technical">Technical</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Sub-Category
                </label>
                <select
                  value={editing.subCategory}
                  onChange={(e) =>
                    setEditing({ ...editing, subCategory: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  {(courseSubCategories[editing.category] || []).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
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
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Test Papers Count
                </label>
                <input
                  type="number"
                  value={editing.testPapersCount}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      testPapersCount: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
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
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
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
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Thumbnail Asset
                </label>
                <select
                  value={editing.thumbnail}
                  onChange={(e) =>
                    setEditing({ ...editing, thumbnail: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  {THUMBNAILS.map((img) => (
                    <option key={img} value={img}>
                      {img}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={editing.shortDescription}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      shortDescription: e.target.value,
                      overview: editing.overview || e.target.value,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Included Subjects (comma separated)
                </label>
                <input
                  type="text"
                  value={subjectsText}
                  onChange={(e) => setSubjectsText(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Syllabus Modules (one per line)
                </label>
                <textarea
                  rows={3}
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1 text-sm font-semibold">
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
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isFeatured}
                  onChange={(e) =>
                    setEditing({ ...editing, isFeatured: e.target.checked })
                  }
                  className="accent-[#0D5EF4]"
                />
                <span>Featured on Homepage</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-full bg-slate-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#0D5EF4] text-white text-xs font-bold"
              >
                Save Course
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
