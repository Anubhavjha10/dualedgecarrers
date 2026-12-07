"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { BackendGender } from "@/lib/services/platform-api";

const EXAM_CHOICES = [
  "JEE Main Session 1",
  "JEE Main Session 2",
  "JEE Advanced",
  "BITSAT",
  "VITEEE",
  "MET",
  "COMEDK",
  "MHT-CET",
  "WBJEE",
  "NEET-UG",
];

const CATEGORIES = ["General", "OBC-NCL", "EWS", "SC", "ST", "Other"];

export default function StudentProfilePage() {
  const {
    currentUser,
    studentProfile,
    backendStudentProfile,
    academicRecords,
    updateStudentProfile,
    saveStudentProfileToBackend,
    addAcademicRecordToBackend,
    deleteAcademicRecordToBackend,
  } = usePlatform();

  // Personal, Guardian & Address fields aligned with UpsertStudentProfileRequest
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<BackendGender | "">("");
  const [category, setCategory] = useState("General");
  const [preferredExams, setPreferredExams] = useState<string[]>([]);
  const [fatherName, setFatherName] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [fatherOccupation, setFatherOccupation] = useState("");
  const [motherName, setMotherName] = useState("");
  const [motherPhone, setMotherPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [savedBanner, setSavedBanner] = useState("");
  const [profileError, setProfileError] = useState("");

  // Academic record form aligned with AddAcademicRecordRequest
  const [academicLevel, setAcademicLevel] = useState("CLASS_12");
  const [schoolName, setSchoolName] = useState("");
  const [boardName, setBoardName] = useState("CBSE");
  const [passingYear, setPassingYear] = useState("");
  const [totalMarks, setTotalMarks] = useState("");
  const [obtainedMarks, setObtainedMarks] = useState("");
  const [percentage, setPercentage] = useState("");
  const [savingRecord, setSavingRecord] = useState(false);
  const [recordError, setRecordError] = useState("");

  useEffect(() => {
    if (backendStudentProfile) {
      setDateOfBirth(backendStudentProfile.dateOfBirth || "");
      setGender(backendStudentProfile.gender || "");
      setCategory(backendStudentProfile.category || "General");
      setPreferredExams(
        backendStudentProfile.targetExam
          ? backendStudentProfile.targetExam
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : []
      );
      setFatherName(backendStudentProfile.fatherName || "");
      setFatherPhone(backendStudentProfile.fatherPhone || "");
      setFatherOccupation(backendStudentProfile.fatherOccupation || "");
      setMotherName(backendStudentProfile.motherName || "");
      setMotherPhone(backendStudentProfile.motherPhone || "");
      setAddress(backendStudentProfile.address || "");
      setCity(backendStudentProfile.city || "");
      setStateName(backendStudentProfile.state || "");
      setPincode(
        backendStudentProfile.pincode ? String(backendStudentProfile.pincode) : ""
      );
    } else {
      setDateOfBirth(studentProfile.dateOfBirth || "");
      setGender(
        studentProfile.gender === "Male"
          ? "MALE"
          : studentProfile.gender === "Female"
            ? "FEMALE"
            : ""
      );
      setCategory(studentProfile.category || "General");
      setPreferredExams(studentProfile.preferredExams || []);
      setFatherName(studentProfile.parentName || "");
      setFatherPhone(studentProfile.parentPhone || "");
      setStateName(studentProfile.domicileState || "");
    }
  }, [backendStudentProfile, studentProfile]);

  const toggleExam = (exam: string) => {
    setPreferredExams((prev) =>
      prev.includes(exam) ? prev.filter((e) => e !== exam) : [...prev, exam]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setSavedBanner("");

    const trimmedPincode = pincode.trim();
    const parsedPincode = trimmedPincode ? Number(trimmedPincode) : null;
    if (
      trimmedPincode &&
      (!Number.isInteger(parsedPincode) || trimmedPincode.length !== 6)
    ) {
      setProfileError("Please enter a valid 6-digit pincode.");
      return;
    }

    setSavingProfile(true);
    try {
      const saved = await saveStudentProfileToBackend({
        targetExam: preferredExams.join(", ") || null,
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        category: category || null,
        fatherName: fatherName.trim() || null,
        fatherPhone: fatherPhone.trim() || null,
        fatherOccupation: fatherOccupation.trim() || null,
        motherName: motherName.trim() || null,
        motherPhone: motherPhone.trim() || null,
        address: address.trim().slice(0, 150) || null,
        city: city.trim() || null,
        state: stateName.trim() || null,
        pincode: parsedPincode,
      });

      updateStudentProfile({
        dateOfBirth: saved.dateOfBirth || "",
        gender:
          saved.gender === "MALE"
            ? "Male"
            : saved.gender === "FEMALE"
              ? "Female"
              : "",
        category: saved.category || "General",
        parentName: saved.fatherName || saved.motherName || "",
        parentPhone: saved.fatherPhone || saved.motherPhone || "",
        domicileState: saved.state || "",
        cityAndAddress: [saved.address, saved.city, saved.pincode]
          .filter(Boolean)
          .join(", "),
        preferredExams,
      });

      setSavedBanner("Profile saved to database.");
      setTimeout(() => setSavedBanner(""), 3500);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Unable to save student profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAcademicRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecordError("");
    if (!academicLevel.trim()) {
      setRecordError("Academic level is required.");
      return;
    }

    setSavingRecord(true);
    try {
      await addAcademicRecordToBackend({
        academicLevel: academicLevel.trim(),
        schoolName: schoolName.trim() || undefined,
        boardName: boardName.trim() || undefined,
        passingYear: passingYear ? Number(passingYear) : undefined,
        totalMarks: totalMarks ? Number(totalMarks) : undefined,
        obtainedMarks: obtainedMarks ? Number(obtainedMarks) : undefined,
        percentage: percentage ? Number(percentage) : undefined,
      });
      setSchoolName("");
      setPassingYear("");
      setTotalMarks("");
      setObtainedMarks("");
      setPercentage("");
    } catch (err) {
      setRecordError(
        err instanceof Error ? err.message : "Failed to add academic record."
      );
    } finally {
      setSavingRecord(false);
    }
  };

  const inputCls =
    "w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none";

  return (
    <StudentShell
      title="My Profile"
      subtitle="Manage your personal details, guardian contacts, address, entrance preferences, and academic records."
    >
      <div className="space-y-6">
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {savedBanner && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="w-5 h-5" />
              <span>{savedBanner}</span>
            </div>
          )}

          {profileError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-center gap-2 text-sm font-semibold text-rose-700">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          {/* Account Summary (Read-Only from Users) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
              Registered Account Info
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-xs font-bold text-[#5C6B7F] block mb-1">
                  Full Name
                </span>
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 font-semibold text-[#0B1C39]">
                  {currentUser?.fullName || studentProfile.fullName || "Not signed in"}
                </div>
              </div>
              <div>
                <span className="text-xs font-bold text-[#5C6B7F] block mb-1">
                  Email Address
                </span>
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 font-semibold text-[#0B1C39]">
                  {currentUser?.email || studentProfile.email || "—"}
                </div>
              </div>
              <div>
                <span className="text-xs font-bold text-[#5C6B7F] block mb-1">
                  Mobile Number
                </span>
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 font-semibold text-[#0B1C39]">
                  {currentUser?.mobile || studentProfile.mobile || "—"}
                </div>
              </div>
            </div>
          </div>

          {/* Personal & Guardian */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
              Personal &amp; Guardian Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as BackendGender | "")}
                  className={inputCls}
                >
                  <option value="">Select gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputCls}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Father&apos;s Name
                </label>
                <input
                  type="text"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="Father / Guardian full name"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Father&apos;s Phone
                </label>
                <input
                  type="tel"
                  value={fatherPhone}
                  onChange={(e) => setFatherPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Father&apos;s Occupation
                </label>
                <input
                  type="text"
                  value={fatherOccupation}
                  onChange={(e) => setFatherOccupation(e.target.value)}
                  placeholder="e.g., Business / Service"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Mother&apos;s Name
                </label>
                <input
                  type="text"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  placeholder="Mother's full name"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Mother&apos;s Phone
                </label>
                <input
                  type="tel"
                  value={motherPhone}
                  onChange={(e) => setMotherPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Address & Target Exams */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
              Address &amp; Target Entrance Examinations
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Street / Locality Address (max 150 chars)
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no., street, locality"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Domicile State"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                  Pincode
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit pincode"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#5C6B7F] mb-2">
                Target Entrance Examinations
              </span>
              <div className="flex flex-wrap gap-2">
                {EXAM_CHOICES.map((ex) => {
                  const selected = preferredExams.includes(ex);
                  return (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => toggleExam(ex)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                        selected
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#5C6B7F]"
                      }`}
                    >
                      {ex}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold px-7 py-3 rounded-full shadow-md transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? "Saving Profile..." : "Save Profile"}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Academic Records (Separate Backend Endpoints) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#0D5EF4]" />
              <span>Academic Records ({academicRecords.length})</span>
            </h2>
            {!backendStudentProfile && (
              <span className="text-xs font-semibold text-amber-700">
                Save your personal profile above first to add academic records.
              </span>
            )}
          </div>

          {recordError && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {recordError}
            </p>
          )}

          {academicRecords.length > 0 && (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
              {academicRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#FAFCFF] text-sm"
                >
                  <div>
                    <div className="font-bold text-[#0B1C39]">
                      {rec.academicLevel.replace(/_/g, " ")}{" "}
                      {rec.boardName ? `• ${rec.boardName}` : ""}
                      {rec.passingYear ? ` (${rec.passingYear})` : ""}
                    </div>
                    <div className="text-xs text-[#5C6B7F] mt-0.5">
                      {rec.schoolName || "School not specified"}
                      {rec.percentage !== null && rec.percentage !== undefined
                        ? ` • ${rec.percentage}%`
                        : ""}
                      {rec.obtainedMarks && rec.totalMarks
                        ? ` (${rec.obtainedMarks}/${rec.totalMarks})`
                        : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteAcademicRecordToBackend(rec.id)}
                    aria-label="Delete academic record"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleAddAcademicRecord}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2"
          >
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Level *
              </label>
              <select
                value={academicLevel}
                onChange={(e) => setAcademicLevel(e.target.value)}
                className={inputCls}
              >
                <option value="CLASS_10">Class 10</option>
                <option value="CLASS_12">Class 12</option>
                <option value="DROPPER">Dropper / Repeater</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Board
              </label>
              <select
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                className={inputCls}
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="State Board">State Board</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                School Name
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="School / Junior College"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Passing Year
              </label>
              <input
                type="number"
                value={passingYear}
                onChange={(e) => setPassingYear(e.target.value)}
                placeholder="e.g., 2026"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Obtained Marks
              </label>
              <input
                type="number"
                value={obtainedMarks}
                onChange={(e) => setObtainedMarks(e.target.value)}
                placeholder="e.g., 450"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Total Marks
              </label>
              <input
                type="number"
                value={totalMarks}
                onChange={(e) => setTotalMarks(e.target.value)}
                placeholder="e.g., 500"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Percentage (%)
              </label>
              <input
                type="number"
                step="0.01"
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                placeholder="Auto or manual %"
                className={inputCls}
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingRecord || !backendStudentProfile}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0B1C39] hover:bg-[#0D5EF4] disabled:opacity-50 text-white text-xs sm:text-sm font-bold py-2.5 px-5 rounded-full transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{savingRecord ? "Adding..." : "Add Record"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </StudentShell>
  );
}
