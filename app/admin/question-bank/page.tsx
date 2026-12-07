"use client";

import React, { useState } from "react";
import { Edit3, FileSpreadsheet, HelpCircle, Plus, Trash2, Upload, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { TestDifficulty, TestQuestion } from "@/lib/types/platform";

function createEmptyQuestion(): TestQuestion {
  return {
    id: `q-${Date.now()}`,
    subject: "Physics",
    topic: "General",
    difficulty: "Moderate",
    questionText: "",
    questionImage: "",
    options: ["Option A", "Option B", "Option C", "Option D"],
    correctOptionIndex: 0,
    explanation: "",
    marks: 4,
    negativeMarks: 1,
  };
}

export default function AdminQuestionBankPage() {
  const { questions, upsertQuestion, deleteQuestion, bulkImportQuestions } =
    usePlatform();
  const [editing, setEditing] = useState<TestQuestion | null>(null);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState(
    "Physics,Electrostatics,Moderate,What is SI unit of electric flux?,N·m²/C,J/C,V/m,C/m²,0,Electric flux Φ = E·A has units (N/C)·m² = N·m²/C.,4,1"
  );
  const [importNotice, setImportNotice] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.questionText.trim()) return;
    upsertQuestion({
      ...editing,
      questionImage: editing.questionImage?.trim() || undefined,
    });
    setEditing(null);
  };

  const handleCsvImport = () => {
    const lines = csvText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: TestQuestion[] = lines
      .map((line, index) => {
        const cols = line.split(",").map((c) => c.trim());
        if (cols.length < 11) return null;
        const [
          subject,
          topic,
          diff,
          questionText,
          opt0,
          opt1,
          opt2,
          opt3,
          correctIdx,
          explanation,
          marks,
          neg,
        ] = cols;
        const parsedDiff: TestDifficulty =
          diff === "Easy" || diff === "Hard" ? diff : "Moderate";
        return {
          id: `q-csv-${Date.now()}-${index}`,
          subject,
          topic,
          difficulty: parsedDiff,
          questionText,
          options: [opt0, opt1, opt2, opt3] as [string, string, string, string],
          correctOptionIndex: Math.min(3, Math.max(0, Number(correctIdx) || 0)),
          explanation,
          marks: Number(marks) || 4,
          negativeMarks: Number(neg) || 1,
        } satisfies TestQuestion;
      })
      .filter((item): item is TestQuestion => item !== null);

    if (parsed.length > 0) {
      bulkImportQuestions(parsed);
      setImportNotice(`Imported ${parsed.length} question(s) into session bank.`);
      setShowCsvModal(false);
    }
  };

  return (
    <AdminShell
      title="Question Bank"
      subtitle="Author MCQ questions, solutions, marking schemes, and preview CSV bulk imports."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#5C6B7F]">
            Total Questions:{" "}
            <strong className="text-[#0B1C39]">{questions.length}</strong>{" "}
            (answers hidden from students before submission)
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setShowCsvModal(true)}
              className="inline-flex items-center gap-2 bg-[#EFF7FF] text-[#0D5EF4] text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
            >
              <Upload className="w-4 h-4" />
              <span>Bulk CSV Import (Future-Ready)</span>
            </button>
            <button
              type="button"
              onClick={() => setEditing(createEmptyQuestion())}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
            >
              <Plus className="w-4 h-4" />
              <span>Add MCQ Question</span>
            </button>
          </div>
        </div>

        {importNotice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-800">
            {importNotice}
          </div>
        )}

        {questions.length === 0 ? (
          <EmptyState
            icon={HelpCircle}
            title="No questions in the Question Bank yet"
            description="Add MCQ questions manually or use Bulk CSV Import so you can attach them to test papers."
            action={{
              label: "Add MCQ Question",
              onClick: () => setEditing(createEmptyQuestion()),
            }}
          />
        ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="bg-[#0D5EF4] text-white px-2.5 py-0.5 rounded-full">
                    Q{idx + 1}
                  </span>
                  <span className="bg-[#EFF7FF] text-[#0D5EF4] px-2.5 py-0.5 rounded-full">
                    {q.subject} • {q.topic}
                  </span>
                  <span className="bg-slate-100 text-[#5C6B7F] px-2.5 py-0.5 rounded-full">
                    {q.difficulty} (+{q.marks} / -{q.negativeMarks})
                  </span>
                </div>

                <div className="space-x-2">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...q })}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1 rounded-full"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteQuestion(q.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-sm font-bold text-[#0B1C39]">
                {q.questionText}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                {q.options.map((opt, optIdx) => (
                  <div
                    key={optIdx}
                    className={`px-3 py-2 rounded-lg border ${
                      optIdx === q.correctOptionIndex
                        ? "bg-emerald-50 border-emerald-300 font-bold text-emerald-900"
                        : "bg-[#FAFCFF] border-slate-200 text-[#5C6B7F]"
                    }`}
                  >
                    ({String.fromCharCode(65 + optIdx)}) {opt}
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#5C6B7F]">
                <strong className="text-[#0B1C39]">Explanation:</strong>{" "}
                {q.explanation}
              </p>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Question Add/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold">MCQ Question Editor</h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={editing.subject}
                  onChange={(e) =>
                    setEditing({ ...editing, subject: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Topic
                </label>
                <input
                  type="text"
                  value={editing.topic}
                  onChange={(e) =>
                    setEditing({ ...editing, topic: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Difficulty
                </label>
                <select
                  value={editing.difficulty}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      difficulty: e.target.value as TestDifficulty,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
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
                required
                value={editing.questionText}
                onChange={(e) =>
                  setEditing({ ...editing, questionText: e.target.value })
                }
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Optional Question Image URL
              </label>
              <input
                type="text"
                value={editing.questionImage ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, questionImage: e.target.value })
                }
                placeholder="/images/engineering-lab.jpg"
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {editing.options.map((opt, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                    Option {String.fromCharCode(65 + idx)}
                  </label>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const nextOpts = [...editing.options] as [
                        string,
                        string,
                        string,
                        string,
                      ];
                      nextOpts[idx] = e.target.value;
                      setEditing({ ...editing, options: nextOpts });
                    }}
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Correct Answer
                </label>
                <select
                  value={editing.correctOptionIndex}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      correctOptionIndex: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Positive Marks
                </label>
                <input
                  type="number"
                  value={editing.marks}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      marks: Number(e.target.value) || 4,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Negative Marks
                </label>
                <input
                  type="number"
                  value={editing.negativeMarks}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      negativeMarks: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Solution Explanation
              </label>
              <textarea
                rows={2}
                value={editing.explanation}
                onChange={(e) =>
                  setEditing({ ...editing, explanation: e.target.value })
                }
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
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
                Save Question
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CSV Bulk Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#0D5EF4]" />
                <h3 className="text-lg font-bold">
                  Bulk CSV Question Import (Future-Ready)
                </h3>
              </div>
              <button type="button" onClick={() => setShowCsvModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-[#5C6B7F]">
              Format:{" "}
              <code>
                Subject,Topic,Difficulty,Question,OptA,OptB,OptC,OptD,CorrectIdx(0-3),Explanation,Marks,NegMarks
              </code>
            </p>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 p-3 text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCsvModal(false)}
                className="px-5 py-2 rounded-full bg-slate-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCsvImport}
                className="px-6 py-2 rounded-full bg-[#0D5EF4] text-white text-xs font-bold"
              >
                Parse &amp; Import Questions
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
