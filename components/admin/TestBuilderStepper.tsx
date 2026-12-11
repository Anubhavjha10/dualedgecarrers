"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Loader2,
  Save,
  Send,
} from "lucide-react";

export const TEST_BUILDER_STEPS = [
  { id: 1, label: "Paper Setup", short: "Setup" },
  { id: 2, label: "Select Subjects", short: "Subjects" },
  { id: 3, label: "Subject Questions", short: "Questions" },
  { id: 4, label: "Review & Publish", short: "Publish" },
] as const;

interface TestBuilderStepperProps {
  currentStep: 1 | 2 | 3 | 4;
  onStepChange?: (step: 1 | 2 | 3 | 4) => void;
  stepHrefBuilder?: (step: 1 | 2 | 3 | 4) => string;
  isPublished: boolean;
  isNew: boolean;
  slug?: string;
  questionCount: number;
  totalMarks: number;
  durationMinutes: number;
  saving?: boolean;
  onSaveDraft?: () => void;
  onPublish?: () => void;
}

export default function TestBuilderStepper({
  currentStep,
  onStepChange,
  stepHrefBuilder,
  isPublished,
  isNew,
  slug,
  questionCount,
  totalMarks,
  durationMinutes,
  saving = false,
  onSaveDraft,
  onPublish,
}: TestBuilderStepperProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
      {/* Top Bar: Navigation, Status Pills & Draft/Publish Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/tests"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1C39] hover:text-[#0D5EF4] bg-[#F3F6FA] px-3.5 py-2 rounded-full transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Tests</span>
          </Link>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${
              isPublished
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            {isPublished ? "Published" : "Draft"}
          </span>

          <div className="hidden sm:flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
              {questionCount} Qs
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
              {totalMarks} Marks
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-[#5C6B7F]">
              {durationMinutes} min
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isNew && slug && isPublished && (
            <Link
              href={`/test-papers/${slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-3.5 py-2 rounded-full transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview</span>
            </Link>
          )}

          {onSaveDraft && (
            <button
              type="button"
              disabled={saving}
              onClick={onSaveDraft}
              className="inline-flex items-center gap-1.5 bg-[#F3F6FA] hover:bg-slate-200 disabled:opacity-60 text-[#0B1C39] text-xs font-bold px-4 py-2 rounded-full transition-colors"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save Draft</span>
            </button>
          )}

          {onPublish && (
            <button
              type="button"
              disabled={saving}
              onClick={onPublish}
              className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs font-bold px-5 py-2 rounded-full shadow-sm transition-colors"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{isPublished ? "Update Live" : "Publish Paper"}</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
        {TEST_BUILDER_STEPS.map((step) => {
          const isCurrent = currentStep === step.id;
          const isDone = currentStep > step.id;

          const inner = (
            <div
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-all ${
                isCurrent
                  ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0B1C39] shadow-xs"
                  : isDone
                    ? "bg-emerald-50/60 border-emerald-200 text-emerald-900 hover:bg-emerald-50"
                    : "bg-[#FAFCFF] border-slate-200 text-[#5C6B7F] hover:border-slate-300"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? "bg-[#0D5EF4] text-white"
                    : isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-[#5C6B7F]"
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : step.id}
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                  Step {step.id}
                </div>
                <div className="text-xs font-bold truncate">{step.label}</div>
              </div>
            </div>
          );

          if (stepHrefBuilder) {
            return (
              <Link key={step.id} href={stepHrefBuilder(step.id)} className="block">
                {inner}
              </Link>
            );
          }

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onStepChange?.(step.id)}
              className="block w-full"
            >
              {inner}
            </button>
          );
        })}
      </div>
    </div>
  );
}
