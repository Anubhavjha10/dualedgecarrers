"use client";

import React from "react";
import Link from "next/link";
import StudentShell from "@/components/student/StudentShell";
import AdmissionProfilingForm, {
  type AdmissionProfileData,
} from "@/components/forms/AdmissionProfilingForm";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentApplyPage() {
  const { studentProfile, submitStudentApplication } = usePlatform();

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

  const handleStudentSubmit = (data: AdmissionProfileData) => {
    const created = submitStudentApplication({
      studentName: data.studentName,
      stream: data.stream,
      targetExams: [...data.engineeringExams, ...data.medicalExams],
      packages: data.admissionPackages,
      certifications: data.technicalCertifications,
      targetSegment: data.targetSegment,
      annualFeeBudget: data.annualFeeBudget,
    });
    return created.referenceNumber;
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

        <AdmissionProfilingForm
          prefillData={prefillData}
          onSubmitSuccess={handleStudentSubmit}
        />
      </div>
    </StudentShell>
  );
}
