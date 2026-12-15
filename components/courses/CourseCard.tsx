"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  ShoppingBag,
} from "lucide-react";
import type { Course } from "@/lib/types/platform";
import { usePlatform } from "@/lib/context/PlatformContext";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";

export default function CourseCard({ course }: { course: Course }) {
  const router = useRouter();
  const { currentUser, addToCart, isItemPurchased } = usePlatform();
  const purchased = isItemPurchased("course", course.id, course.title);
  const isAdminSession = currentUser?.role === "admin";

  const handleEnroll = () => {
    if (purchased || isAdminSession) return;
    addToCart({
      id: course.id,
      itemType: "course",
      title: course.title,
      price: course.discountedPrice,
    });
    router.push("/checkout");
  };

  return (
    <div className="theme-card rounded-2xl overflow-hidden flex flex-col justify-between bg-white">
      <div>
        {/* Thumbnail */}
        <div className="relative aspect-[16/10] w-full bg-slate-100 overflow-hidden">
          <Image
            src={course.thumbnail || "/images/engineering-lab.jpg"}
            alt={course.title}
            fill
            sizes="(max-width: 768px) 100vw, 380px"
            className="object-cover"
          />
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="bg-[#0D5EF4] text-white text-[11px] font-bold px-3 py-1 rounded-full shadow">
              {course.category}
            </span>
            <span className="bg-white/95 text-[#0B1C39] text-[11px] font-bold px-2.5 py-1 rounded-full shadow">
              {course.subCategory}
            </span>
          </div>
          {course.isFeatured && (
            <span className="absolute top-3 right-3 bg-amber-400 text-[#0B1C39] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full shadow">
              Featured
            </span>
          )}
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#5C6B7F] mb-2.5">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#0D5EF4]" />
              {course.duration}
            </span>
            <span className="inline-flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-[#0D5EF4]" />
              {course.includedSubjects.length} Subjects
            </span>
            {course.testPapersCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-[#0D5EF4]" />
                {course.testPapersCount} Mock Tests
              </span>
            )}
          </div>

          <h3 className="text-lg font-bold text-[#0B1C39] leading-snug line-clamp-2">
            {course.title}
          </h3>
          <p className="mt-2 text-xs sm:text-sm text-[#5C6B7F] line-clamp-2 leading-relaxed">
            {course.shortDescription}
          </p>

          {/* Subjects */}
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {course.includedSubjects.slice(0, 3).map((subj) => (
              <span
                key={subj}
                className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#EFF7FF] text-[#0D5EF4] px-2.5 py-0.5 rounded-full"
              >
                <BookOpen className="w-3 h-3" />
                <span>{subj}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Pricing & Actions */}
      <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-3.5">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-[#0B1C39]">
              ₹{course.discountedPrice.toLocaleString("en-IN")}
            </span>
            {course.originalPrice > course.discountedPrice && (
              <span className="text-xs text-slate-400 line-through">
                ₹{course.originalPrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>
          {course.originalPrice > course.discountedPrice && (
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              Save{" "}
              {Math.round(
                ((course.originalPrice - course.discountedPrice) /
                  course.originalPrice) *
                  100
              )}
              %
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex items-center justify-center gap-1 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold py-2.5 px-3 rounded-full transition-colors"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          {purchased ? (
            <a
              href={buildStudentPortalUrl("/student/courses")}
              className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 px-3 rounded-full transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Enrolled</span>
            </a>
          ) : isAdminSession ? (
            <span className="inline-flex items-center justify-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold py-2.5 px-2.5 rounded-full">
              <Lock className="w-3 h-3" />
              <span>Student Only</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleEnroll}
              className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-3 rounded-full transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Enroll Now</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
