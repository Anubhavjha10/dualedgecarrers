"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  MessageCircle,
  MessageSquare,
  Phone,
  Save,
  UserCheck,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { ApplicationStatus } from "@/lib/types/platform";
import {
  formatShortInquiryId,
  INQUIRY_STATUS_OPTIONS,
  parseInquiryCourses,
  parseStructuredInquiryMessage,
  STATUS_BADGE,
  VERTICAL_BADGE,
} from "@/lib/utils/inquiry-helpers";

export default function AdminInquiryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { inquiries, updateInquiryAdmin } = usePlatform();

  const decodedId = decodeURIComponent(params.id ?? "");
  const currentIndex = inquiries.findIndex((i) => i.id === decodedId);
  const inquiry = currentIndex >= 0 ? inquiries[currentIndex] : undefined;

  const prevInquiry = currentIndex > 0 ? inquiries[currentIndex - 1] : null;
  const nextInquiry =
    currentIndex >= 0 && currentIndex < inquiries.length - 1
      ? inquiries[currentIndex + 1]
      : null;

  const [counselor, setCounselor] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Submitted");
  const [followUpDate, setFollowUpDate] = useState("");
  const [counselorNote, setCounselorNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!inquiry) return;
    setCounselor(inquiry.assignedCounselor);
    setStatus(inquiry.currentStatus);
    setFollowUpDate(inquiry.followUpDate ?? "");
    const existingNote =
      inquiry.internalNotes && inquiry.internalNotes !== inquiry.message
        ? inquiry.internalNotes
        : "";
    setCounselorNote(existingNote);
    setSavedNotice(false);
  }, [inquiry]);

  const handleCopyId = () => {
    if (!inquiry || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(inquiry.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiry) return;
    const trimmedNote = counselorNote.trim();
    updateInquiryAdmin(inquiry.id, {
      assignedCounselor: counselor.trim() || "Unassigned",
      currentStatus: status,
      followUpDate,
      internalNotes: trimmedNote || inquiry.message,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  if (!inquiry) {
    return (
      <AdminShell
        title="Inquiry Details"
        subtitle="Review student inquiry details, assign a counselor, and update follow-up status."
      >
        <div className="space-y-6">
          <Link
            href="/admin/inquiries"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Inquiries</span>
          </Link>

          <EmptyState
            icon={MessageSquare}
            title="Inquiry record not found"
            description="This inquiry may not have loaded yet or may have been removed."
            action={{ label: "Return to Inquiries", href: "/admin/inquiries" }}
          />
        </div>
      </AdminShell>
    );
  }

  const tracks = parseInquiryCourses(inquiry.selectedCourse);
  const structuredFields = parseStructuredInquiryMessage(inquiry.message);
  const cleanDigits = inquiry.studentPhone.replace(/\D/g, "");
  const whatsappPhone =
    cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;

  return (
    <AdminShell
      title={`Inquiry ${formatShortInquiryId(inquiry.id)}`}
      subtitle={`${inquiry.studentName} • ${inquiry.applicationType} Vertical`}
    >
      <div className="space-y-6">
        {/* Top Action / Prev-Next Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin/inquiries"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0B1C39] hover:text-[#0D5EF4] bg-white border border-slate-200 px-4 py-2 rounded-full shadow-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Inquiries</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#5C6B7F] mr-1">
              Record {currentIndex + 1} of {inquiries.length}
            </span>
            <button
              type="button"
              disabled={!prevInquiry}
              onClick={() =>
                prevInquiry &&
                router.push(
                  `/admin/inquiries/${encodeURIComponent(prevInquiry.id)}`
                )
              }
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#0B1C39] hover:border-[#0D5EF4] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={!nextInquiry}
              onClick={() =>
                nextInquiry &&
                router.push(
                  `/admin/inquiries/${encodeURIComponent(nextInquiry.id)}`
                )
              }
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#0B1C39] hover:border-[#0D5EF4] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {savedNotice && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Inquiry status and counselor details updated.</span>
          </div>
        )}

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Student Info, Selected Tracks, Intake Details */}
          <div className="lg:col-span-7 space-y-6">
            {/* Student Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        VERTICAL_BADGE[inquiry.applicationType]
                      }`}
                    >
                      {inquiry.applicationType}
                    </span>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        STATUS_BADGE[inquiry.currentStatus]
                      }`}
                    >
                      {inquiry.currentStatus}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0B1C39] pt-1">
                    {inquiry.studentName}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${inquiry.studentPhone}`}
                    className="inline-flex items-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold px-4 py-2 rounded-full transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{inquiry.studentPhone}</span>
                  </a>
                  {whatsappPhone.length >= 10 && (
                    <a
                      href={`https://wa.me/${whatsappPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold px-4 py-2 rounded-full transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C6B7F]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#0B1C39]">
                    ID: {inquiry.id}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#F3F6FA] border border-slate-200 px-2.5 py-1 rounded-md hover:border-[#0D5EF4] hover:text-[#0D5EF4]"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0D5EF4]" />
                    <span>Submitted: {inquiry.submissionDate}</span>
                  </span>
                  <span>Updated: {inquiry.lastUpdated}</span>
                </div>
              </div>
            </div>

            {/* Selected Courses / Services */}
            {tracks.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Selected Courses &amp; Services
                </h3>
                <div className="flex flex-wrap gap-2">
                  {tracks.map((course) => (
                    <span
                      key={course}
                      className="text-xs sm:text-sm font-semibold bg-[#EFF7FF] text-[#0D5EF4] px-3.5 py-1.5 rounded-full"
                    >
                      {course}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Structured Student Intake Details OR Message */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                {structuredFields ? "Student Intake Details" : "Inquiry Message"}
              </h3>
              {structuredFields ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {structuredFields.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-[#FAFCFF] border border-slate-100 px-4 py-3"
                    >
                      <span className="block text-[11px] font-semibold text-[#5C6B7F]">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-[#0B1C39] break-words">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#0B1C39] leading-relaxed whitespace-pre-line">
                  {inquiry.message}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Sticky Update Form */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 lg:sticky lg:top-28"
          >
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#0B1C39]">
                Counselor Assignment &amp; Status
              </h3>
              <p className="text-xs text-[#5C6B7F] mt-0.5">
                Update inquiry stage, assign a counselor, and record call notes.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              >
                {INQUIRY_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                Assigned Counselor
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={counselor}
                  onChange={(e) => setCounselor(e.target.value)}
                  placeholder="Enter counselor name"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                Follow-up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1.5">
                Counselor Follow-up Notes
              </label>
              <textarea
                rows={4}
                value={counselorNote}
                onChange={(e) => setCounselorNote(e.target.value)}
                placeholder="Add call summary, guidance notes, or next steps..."
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
              <Link
                href="/admin/inquiries"
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1C39] transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
