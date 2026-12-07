"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MessageCircle, Send } from "lucide-react";
import { BRAND } from "@/lib/site-data";
import { usePlatform } from "@/lib/context/PlatformContext";

const INQUIRY_TYPES = [
  { id: "engineering", label: "Engineering Admissions Inquiry", vertical: "Engineering" as const },
  { id: "medical", label: "Medical Admissions Inquiry", vertical: "Medical" as const },
  { id: "certifications", label: "Technical Certification Inquiry", vertical: "Technical" as const },
  { id: "general", label: "General Admission Guidance", vertical: "General" as const },
] as const;

type InquiryId = (typeof INQUIRY_TYPES)[number]["id"];

export default function ContactInquiryForm() {
  const searchParams = useSearchParams();
  const { submitEnquiryToBackend } = usePlatform();
  const [inquiryType, setInquiryType] = useState<InquiryId>("engineering");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [studentClass, setStudentClass] = useState("Class 12 Appearing");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const param = searchParams.get("inquiry");
    if (
      param === "engineering" ||
      param === "medical" ||
      param === "certifications" ||
      param === "general"
    ) {
      setInquiryType(param);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.replace(/\D/g, "").length < 10) {
      setError("Please enter your full name and a valid 10-digit phone or WhatsApp number.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const selectedMeta = INQUIRY_TYPES.find((t) => t.id === inquiryType);
      await submitEnquiryToBackend({
        studentName: name.trim(),
        studentPhone: phone.trim(),
        applicationType: selectedMeta?.vertical ?? "General",
        selectedCourse: selectedMeta?.label ?? "General Admission Guidance",
        message: `[${studentClass}] ${message.trim() || "Requested counseling callback."}`,
        source: "CONTACT_FORM",
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit inquiry to backend. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-7 sm:p-9 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-[#0B1C39]">
          Inquiry Prepared Successfully
        </h3>
        <p className="mt-2 text-sm text-[#5C6B7F] max-w-md mx-auto">
          Thank you, <strong className="text-[#0B1C39]">{name}</strong>. For
          immediate counselor assistance on your{" "}
          <strong className="text-[#0B1C39]">
            {INQUIRY_TYPES.find((t) => t.id === inquiryType)?.label}
          </strong>
          , reach our helpline directly via Phone or WhatsApp below.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {BRAND.helplines.map((line) => (
            <a
              key={line.display}
              href={line.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp {line.display}</span>
            </a>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setName("");
            setPhone("");
            setMessage("");
          }}
          className="mt-5 text-xs font-bold text-[#0D5EF4] hover:underline"
        >
          Submit Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Inquiry Type Selector Pills */}
      <div>
        <span className="block text-sm font-semibold text-[#0B1C39] mb-2">
          Select Inquiry Category
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {INQUIRY_TYPES.map((type) => {
            const active = inquiryType === type.id;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => setInquiryType(type.id)}
                className={`text-left px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                  active
                    ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                    : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2">
          {error}
        </p>
      )}

      {/* Matching Contact.jpeg 2-column soft-gray inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter Student / Parent Name *"
          className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
        />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone / WhatsApp Number *"
          className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <select
          value={studentClass}
          onChange={(e) => setStudentClass(e.target.value)}
          aria-label="Academic Status"
          className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
        >
          <option value="Class 12 Appearing">Class 12 Appearing</option>
          <option value="Class 12 Passed">Class 12 Passed</option>
          <option value="Dropper">1st / 2nd Year Dropper</option>
          <option value="Parent Inquiry">Parent / Guardian Inquiry</option>
        </select>

        <input
          type="text"
          readOnly
          value={
            INQUIRY_TYPES.find((t) => t.id === inquiryType)?.label ?? ""
          }
          aria-label="Selected Inquiry Category"
          className="w-full rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] px-4 py-3.5 text-sm font-semibold text-[#0D5EF4] focus:outline-none"
        />
      </div>

      <textarea
        rows={4}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Tell us about target entrance exams (JEE, NEET-UG, BITSAT, State CETs) or pre-college certification goals..."
        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
      />

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold px-8 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/25 transition-all"
        >
          <span>{submitting ? "Sending Inquiry..." : "Send Admission Inquiry"}</span>
          <Send className="w-4 h-4" />
        </button>

        <a
          href={BRAND.helplines[0].whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-6 py-3.5 rounded-full transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Chat on WhatsApp</span>
        </a>
      </div>
    </form>
  );
}
