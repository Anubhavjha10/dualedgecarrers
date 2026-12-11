"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Edit3,
  FolderTree,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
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
    isPublished: false,
    isArchived: false,
  };
}

export default function AdminCoursesPage() {
  const {
    courses,
    courseSubCategories,
    addCourseSubCategory,
    upsertCourse,
    upsertCourseAsync,
    deleteCourseAsync,
  } = usePlatform();

  // Table Filters
  const [categoryFilter, setCategoryFilter] = useState<
    "All" | CourseMainCategory
  >("All");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [editing, setEditing] = useState<Course | null>(null);
  const [subjectsText, setSubjectsText] = useState("");
  const [syllabusText, setSyllabusText] = useState("");
  const [outcomesText, setOutcomesText] = useState("");
  const [newSubCategoryInput, setNewSubCategoryInput] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete & Status Feedback
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      const matchCat =
        categoryFilter === "All" || c.category === categoryFilter;
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "published" && c.isPublished) ||
        (statusFilter === "draft" && !c.isPublished);
      const matchQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.subCategory.toLowerCase().includes(q);
      return matchCat && matchStatus && matchQuery;
    });
  }, [courses, categoryFilter, statusFilter, searchQuery]);

  const openModal = (course?: Course) => {
    const target = course
      ? { ...course }
      : createEmptyCourse(courseSubCategories);
    setEditing(target);
    setSubjectsText(target.includedSubjects.join(", "));
    setSyllabusText(target.syllabus.join("\n"));
    setOutcomesText(target.learningOutcomes.join("\n"));
    setNewSubCategoryInput("");
    setConfirmDeleteId(null);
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    setBanner(null);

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

    const payload: Course = {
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
    };

    try {
      await upsertCourseAsync(payload);
      setBanner({
        type: "success",
        text: `Course "${payload.title}" saved successfully.`,
      });
      setEditing(null);
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to save course. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    setDeletingId(course.id);
    setBanner(null);
    try {
      await deleteCourseAsync(course.id);
      setConfirmDeleteId(null);
      if (editing?.id === course.id) {
        setEditing(null);
      }
      setBanner({
        type: "success",
        text: `Course "${course.title}" deleted permanently.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to delete course right now. It may have linked enrollments or orders.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const subCatOptions = editing
    ? Array.from(
        new Set([
          ...(courseSubCategories[editing.category] || []),
          ...(editing.subCategory ? [editing.subCategory] : []),
        ])
      )
    : [];

  const isEditingExisting = Boolean(
    editing && courses.some((c) => c.id === editing.id)
  );

  return (
    <AdminShell
      title="Courses Management"
      subtitle="Create, filter, edit, publish/draft, or delete courses across Engineering, Medical, and Technical tracks."
    >
      <div className="space-y-5">
        {/* Top Summary + Primary CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#5C6B7F]">
            <span>
              Total Courses:{" "}
              <strong className="text-[#0B1C39]">{courses.length}</strong>
            </span>
            <span className="text-slate-300">•</span>
            <Link
              href="/admin/course-categories"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5EF4] hover:underline"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>Manage Course Categories</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Course</span>
          </button>
        </div>

        {/* Search & Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["All", "Engineering", "Medical", "Technical"] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
                    categoryFilter === cat
                      ? "bg-[#0D5EF4] text-white"
                      : "bg-[#F3F6FA] text-[#0B1C39] hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              )
            )}

            <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

            {(["all", "published", "draft"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-colors ${
                  statusFilter === st
                    ? st === "draft"
                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-slate-100 text-[#5C6B7F]"
                }`}
              >
                {st === "all" ? "All Status" : st}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search course title or sub-category..."
              className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
            />
          </div>
        </div>

        {/* Status Feedback Banner */}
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

        {/* Courses List */}
        {filteredCourses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={
              courses.length === 0
                ? "No courses created yet"
                : "No courses match your filters"
            }
            description={
              courses.length === 0
                ? "Add your first Engineering, Medical, or Technical course to list it on the public catalog."
                : "Try clearing the search query or switching category/status filters."
            }
            action={
              courses.length === 0
                ? { label: "Add New Course", onClick: () => openModal() }
                : undefined
            }
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-[#5C6B7F]">
                  <tr>
                    <th className="py-3.5 px-5">Course</th>
                    <th className="py-3.5 px-5">Category</th>
                    <th className="py-3.5 px-5">Duration</th>
                    <th className="py-3.5 px-5">Pricing</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCourses.map((c) => {
                    const isConfirming = confirmDeleteId === c.id;
                    const isDeleting = deletingId === c.id;

                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-[#FAFCFF] transition-colors align-middle"
                      >
                        <td className="py-4 px-5 max-w-xs">
                          <div className="font-bold text-[#0B1C39] truncate">
                            {c.title}
                          </div>
                          <div className="text-xs text-[#5C6B7F] truncate mt-0.5">
                            {c.shortDescription || "No short summary"}
                          </div>
                        </td>
                        <td className="py-4 px-5 text-xs whitespace-nowrap">
                          <span className="font-bold text-[#0D5EF4] block">
                            {c.category}
                          </span>
                          <span className="text-[#5C6B7F]">
                            {c.subCategory || "—"}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-xs text-[#5C6B7F] whitespace-nowrap">
                          <div>{c.duration}</div>
                          <div className="text-[11px]">
                            {c.testPapersCount} Tests
                          </div>
                        </td>
                        <td className="py-4 px-5 text-xs whitespace-nowrap">
                          <div className="font-extrabold text-[#0B1C39]">
                            ₹{c.discountedPrice.toLocaleString("en-IN")}
                          </div>
                          {c.originalPrice > c.discountedPrice && (
                            <div className="text-slate-400 line-through">
                              ₹{c.originalPrice.toLocaleString("en-IN")}
                            </div>
                          )}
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
                                : "bg-amber-50 text-amber-800"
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
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => void handleDeleteCourse(c)}
                                className="inline-flex items-center gap-1 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-full disabled:opacity-60"
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>Confirm Delete</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-[#0B1C39] px-3 py-1.5 rounded-full"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openModal(c)}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-3 py-1.5 rounded-full transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(c.id)}
                                className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-full transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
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
                  {isEditingExisting ? "Edit Course" : "Create New Course"}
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
            <div className="shrink-0 px-6 py-3.5 bg-[#FAFCFF] border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                {isEditingExisting &&
                  (confirmDeleteId === editing.id ? (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deletingId === editing.id}
                        onClick={() => void handleDeleteCourse(editing)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
                      >
                        {deletingId === editing.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>Confirm Delete Course</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2 rounded-full bg-slate-200 text-xs font-bold text-[#0B1C39]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editing.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Course</span>
                    </button>
                  ))}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-[#0B1C39] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs font-bold shadow-sm transition-colors"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{saving ? "Saving..." : "Save Course"}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
