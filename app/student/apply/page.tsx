"use client";

import React from "react";
import Link from "next/link";
import StudentShell from "@/components/student/StudentShell";
import AdmissionProfilingForm, {
  type AdmissionProfileData,
} from "@/components/forms/AdmissionProfilingForm";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentApplyPage() {
  const {
    studentProfile,
    applicationServices,
    submitStudentApplicationToBackend,
  } = usePlatform();
  const [selectedServiceId, setSelectedServiceId] = React.useState("");

  const prefillData: Partial<AdmissionProfileData> = {
    studentName: studentProfile.fullName,
    dateOfBirth: studentProfile.dateOfBirth,
    gender: studentProfile.gender,
    category: studentProfile.category,
    studentWhatsApp: studentProfile.whatsapp,
    parentPhone: studentProfile.parentPhone,
    parentName: studentProfile.parentName,
    domicileState: studentProfile.domicileState,
    cityAndAddress: studentProfile.cityAndAddress,
    academicStatus: studentProfile.academicStatus,
    board: studentProfile.board,
    schoolName: studentProfile.schoolName,
    tenthPercentage: studentProfile.tenthPercentage,
    twelfthPercentage: studentProfile.twelfthPercentage,
    physicsMarks: studentProfile.physicsMarks,
    chemistryMarks: studentProfile.chemistryMarks,
    mathematicsMarks: studentProfile.mathematicsMarks,
    biologyMarks: studentProfile.biologyMarks,
    stream: studentProfile.stream,
  };

  const handleStudentSubmit = async (data: AdmissionProfileData) => {
    const targetExams = [...data.engineeringExams, ...data.medicalExams];
    const ref = await submitStudentApplicationToBackend({
      applicationServiceId: selectedServiceId || undefined,
      examSession: targetExams[0],
      stream: data.stream,
      targetExams,
      packages: data.admissionPackages,
      certifications: data.technicalCertifications,
      targetSegment: data.targetSegment,
      annualFeeBudget: data.annualFeeBudget,
      notes: `10th: ${data.tenthPercentage}% | 12th: ${data.twelfthPercentage || "Appearing"} | Domicile: ${data.domicileState}`,
    });
    return ref;
  };

  return (
    <StudentShell
      title="Apply for Admission"
      subtitle="Prefilled from your Student Profile — submit a new counseling application and receive a reference number."
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#0B1C39]">
          <span>
            Fields have been prefilled from{" "}
            <strong>{studentProfile.fullName || "your"}</strong> profile.
            Submitting will generate a tracking reference number in{" "}
            <strong>Admission Applications</strong>.
          </span>
          <Link
            href="/student/applications"
            className="font-bold text-[#0D5EF4] hover:underline"
          >
            View Tracked Applications →
          </Link>
        </div>

        {applicationServices.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#5C6B7F] mb-2">
              Optional Application Service Track
            </label>
            <select
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm text-[#0B1C39]"
            >
              <option value="">
                General Counseling Intake (Submit as Tracked Inquiry)
              </option>
              {applicationServices.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name} (₹{Number(svc.baseFee).toLocaleString("en-IN")})
                </option>
              ))}
            </select>
          </div>
        )}

        <AdmissionProfilingForm
          prefillData={prefillData}
          onSubmitSuccess={handleStudentSubmit}
        />
      </div>
    </StudentShell>
  );
}
