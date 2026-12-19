"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import type { TestQuestion } from "@/lib/types/platform";
import MathText from "@/components/ui/MathText";
import {
  downloadSampleQuestionCsv,
  parseQuestionCsv,
} from "@/lib/utils/question-csv";

interface CsvImportPanelProps {
  actionLabel?: string;
  defaultSubject?: string;
  forceSubject?: boolean;
  onImport: (questions: TestQuestion[]) => Promise<void> | void;
  onClose: () => void;
}

export default function CsvImportPanel({
  actionLabel = "Import Questions",
  defaultSubject,
  forceSubject = false,
  onImport,
  onClose,
}: CsvImportPanelProps) {
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");

  const parsed = useMemo(() => {
    const raw = parseQuestionCsv(csvText);
    if (!defaultSubject) return raw;
    return {
      ...raw,
      valid: raw.valid.map((q) => ({
        ...q,
        subject: forceSubject
          ? defaultSubject
          : q.subject && q.subject !== "General"
            ? q.subject
            : defaultSubject,
      })),
    };
  }, [csvText, defaultSubject, forceSubject]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleConfirmImport = async () => {
    if (parsed.valid.length === 0) return;
    setError("");
    setImporting(true);
    try {
      await onImport(parsed.valid);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-[#0D5EF4]/25 p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-[#0D5EF4]" />
          <div>
            <h4 className="text-sm sm:text-base font-bold text-[#0B1C39]">
              Bulk CSV Question Import
            </h4>
            <p className="text-xs text-[#5C6B7F]">
              Upload a <code>.csv</code> file or paste rows below to preview before importing.
              {forceSubject && defaultSubject && (
                <span className="ml-1.5 inline-flex items-center px-2 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4] font-bold">
                  Subject set to {defaultSubject}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={downloadSampleQuestionCsv}
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] px-3.5 py-1.5 rounded-full"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Sample CSV</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CSV import"
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAFCFF] border border-slate-200 px-4 py-3 text-xs">
        <code className="text-[#5C6B7F] break-all">
          Subject,Topic,Difficulty,Question,OptA,OptB,OptC,OptD,CorrectIdx(0-3),Explanation,ImageURL,Marks,NegMarks
        </code>
        <label className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:border-[#0D5EF4] text-[#0B1C39] font-bold px-3.5 py-1.5 rounded-full cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5 text-[#0D5EF4]" />
          <span>Choose .CSV File</span>
          <input
            type="file"
            accept=".csv,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>

      <textarea
        rows={5}
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        placeholder="Paste CSV rows here or upload a .csv file above..."
        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 p-3 text-xs font-mono text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
      />

      {csvText.trim() && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{parsed.valid.length} Valid Question(s)</span>
            </span>
            {parsed.errors.length > 0 && (
              <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-3 py-1 rounded-full">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{parsed.errors.length} Row Error(s)</span>
              </span>
            )}
          </div>

          {parsed.errors.length > 0 && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 space-y-1 max-h-28 overflow-y-auto clean-scrollbar">
              {parsed.errors.map((e) => (
                <div key={e.line}>
                  <strong>Line {e.line}:</strong> {e.reason}
                </div>
              ))}
            </div>
          )}

          {parsed.valid.length > 0 && (
            <div className="rounded-xl border border-slate-200 overflow-hidden max-h-40 overflow-y-auto clean-scrollbar">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-[#5C6B7F]">
                  <tr>
                    <th className="py-2 px-3">Subject</th>
                    <th className="py-2 px-3">Question</th>
                    <th className="py-2 px-3">Correct</th>
                    <th className="py-2 px-3">Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsed.valid.slice(0, 8).map((q) => (
                    <tr key={q.id}>
                      <td className="py-2 px-3 font-semibold text-[#0D5EF4] whitespace-nowrap">
                        {q.subject}
                      </td>
                      <td className="py-2 px-3 text-[#0B1C39] max-w-xs space-y-1.5">
                        <MathText text={q.questionText} />
                        {q.questionImage && (
                          <div className="flex items-center gap-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={q.questionImage}
                              alt="Question preview"
                              className="h-10 w-auto rounded border border-slate-200 bg-slate-50 object-contain"
                            />
                            <span className="text-[11px] text-[#5C6B7F] truncate max-w-[160px]">
                              {q.questionImage}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 font-bold">
                        {String.fromCharCode(65 + q.correctOptionIndex)}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        +{q.marks}/-{q.negativeMarks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1C39]"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={parsed.valid.length === 0 || importing}
          onClick={() => void handleConfirmImport()}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-50 text-white text-xs font-bold"
        >
          {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>
            {importing
              ? "Importing..."
              : `${actionLabel} (${parsed.valid.length})`}
          </span>
        </button>
      </div>
    </div>
  );
}
