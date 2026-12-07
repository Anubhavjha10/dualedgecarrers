"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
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

function createEmptyCourse(
  subCategories: Record<CourseMainCategory, string[]>
): Course {
  return {
    id: `crs-${Date.now()}`,
    slug: "",
    title: "",
    category: "Engineering",
    subCategory: subCategories.Engineering?.[0] ?? "",
    shortDescription: "",
    overview: "",
    thumbnail: "/images/engineering-lab.jpg",
    duration: "4 Months",
    includedSubjects: [],
    syllabus: [],
    learningOutcomes: [],
    testPapersCount: 10,
    originalPrice: 9999,
    discountedPrice: 5999,
    isFeatured: false,
    isPublished: true,
    isArchived: false,
  };
}

export default function AdminCoursesPage() {
  const {
    courses,
    courseSubCategories,
    addCourseSubCategory,
    upsertCourse,
    deleteCourse,
  } = usePlatform();

  const [editing, setEditing] = useState<Course | null>(null);
  const [subjectsText, setSubjectsText] = useState("");
  const [syllabusText, setSyllabusText] = useState("");
  const [outcomesText, setOutcomesText] = useState("");
  const [newSubCategoryInput, setNewSubCategoryInput] = useState("");

  const openModal = (course?: Course) => {
    const target = course
      ? { ...course }
      : createEmptyCourse(courseSubCategories);
    setEditing(target);
    setSubjectsText(target.includedSubjects.join(", "));
    setSyllabusText(target.syllabus.join("\n"));
    setOutcomesText(target.learningOutcomes.join("\n"));
    setNewSubCategoryInput("");
  };

  const handleAddInlineSubCategory = () => {
    if (!editing) return;
    const trimmed = newSubCategoryInput.trim();
    if (!trimmed) return;
    addCourseSubCategory(editing.category, trimmed);
    setEditing({ ...editing, subCategory: trimmed });
    setNewSubCategoryInput("");
  };

  useEffect(() => {
    if (!editing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditing(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editing]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const slug =
      editing.slug.trim() ||
      editing.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const resolvedSub =
      editing.subCategory.trim() ||
      courseSubCategories[editing.category]?.[0] ||
      editing.category;

    upsertCourse({
      ...editing,
      slug,
      subCategory: resolvedSub,
      overview: editing.overview.trim() || editing.shortDescription.trim(),
      includedSubjects: subjectsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      syllabus: syllabusText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      learningOutcomes: outcomesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditing(null);
  };

  const subCatOptions = editing
    ? Array.from(
        new Set([
          ...(courseSubCategories[editing.category] || []),
          ...(editing.subCategory ? [editing.subCategory] : []),
        ])
      )
    : [];

  return (
    <AdminShell
      title="Courses Management"
      subtitle="Create, edit, categorize, feature, publish/unpublish, or remove courses."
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
                        {c.duration} • {c.testPapersCount} Tests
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
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            {/* Fixed Modal Header */}
            <div className="shrink-0 px-6 py-4 bg-white border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  {courses.some((c) => c.id === editing.id)
                    ? "Edit Course"
                    : "Create New Course"}
                </h3>
                <p className="text-xs text-[#5C6B7F]">
                  Configure course details, syllabus, pricing, and visibility.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain clean-scrollbar p-5 sm:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Core Details, Category & Curriculum */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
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
                        placeholder="e.g., JEE Main Strategic Rank Booster"
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                        URL Slug (auto if blank)
                      </label>
                      <input
                        type="text"
                        value={editing.slug}
                        onChange={(e) =>
                          setEditing({ ...editing, slug: e.target.value })
                        }
                        placeholder="e.g., jee-main-rank-booster"
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Category & Sub-Category Block */}
                  <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                          Main Category *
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
                          className="w-full rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm font-semibold text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                        >
                          <option value="Engineering">Engineering</option>
                          <option value="Medical">Medical</option>
                          <option value="Technical">Technical</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                          Sub-Category *
                        </label>
                        <select
                          value={editing.subCategory}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              subCategory: e.target.value,
                            })
                          }
                          className="w-full rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm font-semibold text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                        >
                          {subCatOptions.length === 0 && (
                            <option value="">
                              No sub-categories yet — quick-add below
                            </option>
                          )}
                          {subCatOptions.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newSubCategoryInput}
                        onChange={(e) => setNewSubCategoryInput(e.target.value)}
                        placeholder={`Quick-add new ${editing.category} sub-category...`}
                        className="flex-1 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddInlineSubCategory}
                        className="px-4 py-2 rounded-xl bg-[#EFF7FF] text-[#0D5EF4] text-xs font-bold hover:bg-blue-100 shrink-0 transition-colors"
                      >
                        + Add &amp; Select
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                        Short Description
                      </label>
                      <textarea
                        rows={3}
                        value={editing.shortDescription}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            shortDescription: e.target.value,
                          })
                        }
                        placeholder="Brief card summary..."
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                        Detailed Overview
                      </label>
                      <textarea
                        rows={3}
                        value={editing.overview}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            overview: e.target.value,
                          })
                        }
                        placeholder="Comprehensive course overview..."
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                        Syllabus Modules (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={syllabusText}
                        onChange={(e) => setSyllabusText(e.target.value)}
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                        Learning Outcomes (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={outcomesText}
                        onChange={(e) => setOutcomesText(e.target.value)}
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column: Pricing, Media, Subjects & Visibility */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-3.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                      Duration &amp; Pricing
                    </span>
                    <div className="grid grid-cols-2 gap-3">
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
                          className="w-full rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                          Test Papers Count
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editing.testPapersCount}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              testPapersCount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                          Original Price (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editing.originalPrice}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              originalPrice: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                          Discounted Price (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editing.discountedPrice}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              discountedPrice: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                      Included Subjects (comma separated)
                    </label>
                    <input
                      type="text"
                      value={subjectsText}
                      onChange={(e) => setSubjectsText(e.target.value)}
                      className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    />
                  </div>

                  <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-2.5">
                    <label className="block text-xs font-bold text-[#5C6B7F]">
                      Thumbnail Asset
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="relative w-16 h-11 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                        <Image
                          src={editing.thumbnail || "/images/engineering-lab.jpg"}
                          alt="Course thumbnail preview"
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <select
                        value={editing.thumbnail}
                        onChange={(e) =>
                          setEditing({ ...editing, thumbnail: e.target.value })
                        }
                        className="flex-1 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs sm:text-sm text-[#0B1C39] focus:border-[#0D5EF4] focus:outline-none"
                      >
                        {THUMBNAILS.map((img) => (
                          <option key={img} value={img}>
                            {img}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-2.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                      Publishing Flags
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2 text-xs sm:text-sm font-semibold">
                      <label className="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2 cursor-pointer">
                        <span>Published</span>
                        <input
                          type="checkbox"
                          checked={editing.isPublished}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              isPublished: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-[#0D5EF4]"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2 cursor-pointer">
                        <span>Featured on Homepage</span>
                        <input
                          type="checkbox"
                          checked={editing.isFeatured}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              isFeatured: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-[#0D5EF4]"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2 cursor-pointer">
                        <span>Archived</span>
                        <input
                          type="checkbox"
                          checked={Boolean(editing.isArchived)}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              isArchived: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-[#0D5EF4]"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Fixed Modal Footer */}
            <div className="shrink-0 px-6 py-3.5 bg-[#FAFCFF] border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-[#0B1C39] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold shadow-sm transition-colors"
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
