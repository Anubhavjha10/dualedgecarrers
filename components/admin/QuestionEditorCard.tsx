"use client";

import React, { useState } from "react";
import { Check, Loader2, Lock, Plus, Save, X } from "lucide-react";
import type { TestDifficulty, TestQuestion } from "@/lib/types/platform";

export function createBlankQuestion(defaultSubject = "Physics"): TestQuestion {
  return {
    id: `q-${Date.now()}`,
    subject: defaultSubject,
    topic: "General",
    difficulty: "Moderate",
    questionText: "",
    questionImage: "",
    options: ["", "", "", ""],
    correctOptionIndex: 0,
    explanation: "",
    marks: 4,
    negativeMarks: 1,
  };
}

interface QuestionEditorCardProps {
  initialQuestion?: TestQuestion;
  defaultSubject?: string;
  lockedSubject?: string;
  subjectOptions?: string[];
  submitLabel?: string;
  allowAddAnother?: boolean;
  onSave: (q: TestQuestion, addAnother: boolean) => Promise<void> | void;
  onCancel: () => void;
}

export default function QuestionEditorCard({
  initialQuestion,
  defaultSubject = "Physics",
  lockedSubject,
  subjectOptions = [],
  submitLabel = "Save Question",
  allowAddAnother = false,
  onSave,
  onCancel,
}: QuestionEditorCardProps) {
  const effectiveDefaultSubject = lockedSubject || defaultSubject;
  const [draft, setDraft] = useState<TestQuestion>(() =>
    initialQuestion
      ? {
          ...initialQuestion,
          subject: lockedSubject || initialQuestion.subject,
          options: [...initialQuestion.options],
        }
      : createBlankQuestion(effectiveDefaultSubject)
  );
  const [customSubjectMode, setCustomSubjectMode] = useState(
    () =>
      !lockedSubject &&
      subjectOptions.length > 0 &&
      !subjectOptions.some(
        (s) =>
          s.toLowerCase() ===
          (initialQuestion?.subject || effectiveDefaultSubject).toLowerCase()
      )
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (addAnother: boolean) => {
    if (!draft.questionText.trim()) {
      setError("Please enter the question text.");
      return;
    }
    if (draft.options.some((opt) => !opt.trim())) {
      setError("Please fill all 4 options (A, B, C, D).");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const resolvedSubject =
        lockedSubject?.trim() || draft.subject.trim() || "General";
      await onSave(
        {
          ...draft,
          subject: resolvedSubject,
          topic: draft.topic.trim() || "General",
          questionText: draft.questionText.trim(),
          questionImage: draft.questionImage?.trim() || undefined,
          options: draft.options.map((o) => o.trim()) as [
            string,
            string,
            string,
            string,
          ],
          explanation: draft.explanation.trim(),
        },
        addAnother
      );
      if (addAnother) {
        setDraft(createBlankQuestion(resolvedSubject || effectiveDefaultSubject));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save question."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-[#0D5EF4]/25 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h4 className="text-sm sm:text-base font-bold text-[#0B1C39]">
            {initialQuestion ? "Edit MCQ Question" : "Add New MCQ Question"}
          </h4>
          <p className="text-xs text-[#5C6B7F]">
            Click the option letter badge to mark the correct answer.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close question editor"
          className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
            Subject
          </label>
          {lockedSubject ? (
            <div className="w-full rounded-xl bg-[#EFF7FF] border border-[#0D5EF4]/30 px-3 py-2 text-sm font-bold text-[#0D5EF4] flex items-center justify-between gap-2">
              <span className="truncate">{lockedSubject}</span>
              <Lock className="w-3.5 h-3.5 shrink-0 opacity-75" />
            </div>
          ) : subjectOptions.length > 0 && !customSubjectMode ? (
            <select
              value={draft.subject}
              onChange={(e) => {
                if (e.target.value === "__custom__") {
                  setCustomSubjectMode(true);
                  setDraft({ ...draft, subject: "" });
                } else {
                  setDraft({ ...draft, subject: e.target.value });
                }
              }}
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
            >
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
              <option value="__custom__">+ Custom Subject...</option>
            </select>
          ) : (
            <div className="flex gap-1.5">
              <input
                type="text"
                value={draft.subject}
                onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                placeholder="e.g., Physics"
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              />
              {subjectOptions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomSubjectMode(false);
                    setDraft({
                      ...draft,
                      subject: subjectOptions[0] || defaultSubject,
                    });
                  }}
                  className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-[#5C6B7F] shrink-0"
                >
                  List
                </button>
              )}
            </div>
          )}
        </div>
        <div>
          <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
            Topic
          </label>
          <input
            type="text"
            value={draft.topic}
            onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
            placeholder="e.g., Electrostatics"
            className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
            Difficulty
          </label>
          <select
            value={draft.difficulty}
            onChange={(e) =>
              setDraft({
                ...draft,
                difficulty: e.target.value as TestDifficulty,
              })
            }
            className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
          >
            <option value="Easy">Easy</option>
            <option value="Moderate">Moderate</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
          Question Text *
        </label>
        <textarea
          rows={3}
          value={draft.questionText}
          onChange={(e) => setDraft({ ...draft, questionText: e.target.value })}
          placeholder="Type the complete question prompt..."
          className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
        />
      </div>

      {/* Options with direct Correct radio pill */}
      <div className="space-y-2">
        <span className="block text-xs font-bold text-[#5C6B7F]">
          Answer Options * (select correct answer)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {draft.options.map((opt, idx) => {
            const isCorrect = draft.correctOptionIndex === idx;
            return (
              <div
                key={idx}
                className={`flex items-center gap-2 rounded-xl border p-1.5 transition-colors ${
                  isCorrect
                    ? "bg-emerald-50/70 border-emerald-400"
                    : "bg-[#F3F6FA] border-slate-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setDraft({ ...draft, correctOptionIndex: idx })
                  }
                  title={`Mark Option ${String.fromCharCode(65 + idx)} as correct`}
                  className={`w-8 h-8 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors ${
                    isCorrect
                      ? "bg-emerald-600 text-white"
                      : "bg-white text-[#5C6B7F] border border-slate-200 hover:border-[#0D5EF4]"
                  }`}
                >
                  {isCorrect ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    String.fromCharCode(65 + idx)
                  )}
                </button>
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const nextOpts = [...draft.options] as [
                      string,
                      string,
                      string,
                      string,
                    ];
                    nextOpts[idx] = e.target.value;
                    setDraft({ ...draft, options: nextOpts });
                  }}
                  placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                  className="flex-1 bg-transparent px-1.5 py-1.5 text-sm text-[#0B1C39] focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
            Optional Question Image URL
          </label>
          <input
            type="text"
            value={draft.questionImage ?? ""}
            onChange={(e) =>
              setDraft({ ...draft, questionImage: e.target.value })
            }
            placeholder="https://... or /images/..."
            className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
            + Marks
          </label>
          <input
            type="number"
            min={1}
            value={draft.marks}
            onChange={(e) =>
              setDraft({ ...draft, marks: Number(e.target.value) || 4 })
            }
            className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
            - Negative
          </label>
          <input
            type="number"
            min={0}
            step="0.25"
            value={draft.negativeMarks}
            onChange={(e) =>
              setDraft({
                ...draft,
                negativeMarks: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
          Solution Explanation
        </label>
        <textarea
          rows={2}
          value={draft.explanation}
          onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
          placeholder="Step-by-step explanation shown to students after submission..."
          className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1C39] transition-colors"
        >
          Cancel
        </button>
        {allowAddAnother && !initialQuestion && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSubmit(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold disabled:opacity-60 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save &amp; Add Another</span>
          </button>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSubmit(false)}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold disabled:opacity-60 transition-colors"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>{saving ? "Saving..." : submitLabel}</span>
        </button>
      </div>
    </div>
  );
}
