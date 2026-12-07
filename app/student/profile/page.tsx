"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import { usePlatform } from "@/lib/context/PlatformContext";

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

export default function StudentProfilePage() {
  const { studentProfile, updateStudentProfile } = usePlatform();
  const [form, setForm] = useState(studentProfile);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setForm(studentProfile);
  }, [studentProfile]);

  const toggleExam = (exam: string) => {
    setForm((prev) => ({
      ...prev,
      preferredExams: prev.preferredExams.includes(exam)
        ? prev.preferredExams.filter((e) => e !== exam)
        : [...prev.preferredExams, exam],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateStudentProfile(form);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const inputCls =
    "w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none";

  return (
    <StudentShell
      title="My Profile"
      subtitle="Manage your personal, contact, academic, and entrance exam preferences."
    >
      <form onSubmit={handleSave} className="space-y-6">
        {savedBanner && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="w-5 h-5" />
            <span>Profile updated in current session (prefills Admission Form).</span>
          </div>
        )}

        {/* Personal & Contact */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
            Personal &amp; Contact Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) =>
                  setForm({ ...form, dateOfBirth: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Mobile / WhatsApp
              </label>
              <input
                type="tel"
                value={form.whatsapp}
                onChange={(e) =>
                  setForm({
                    ...form,
                    whatsapp: e.target.value,
                    mobile: e.target.value,
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Parent / Guardian Name
              </label>
              <input
                type="text"
                value={form.parentName}
                onChange={(e) =>
                  setForm({ ...form, parentName: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Parent Phone
              </label>
              <input
                type="tel"
                value={form.parentPhone}
                onChange={(e) =>
                  setForm({ ...form, parentPhone: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Domicile State
              </label>
              <input
                type="text"
                value={form.domicileState}
                onChange={(e) =>
                  setForm({ ...form, domicileState: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Current City &amp; Address
              </label>
              <input
                type="text"
                value={form.cityAndAddress}
                onChange={(e) =>
                  setForm({ ...form, cityAndAddress: e.target.value })
                }
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Academic Background */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
            Academic Background &amp; Stream
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Status
              </label>
              <select
                value={form.academicStatus}
                onChange={(e) =>
                  setForm({ ...form, academicStatus: e.target.value })
                }
                className={inputCls}
              >
                <option value="Class 12 Appearing">Class 12 Appearing</option>
                <option value="Class 12 Passed">Class 12 Passed</option>
                <option value="1st Year Dropper">1st Year Dropper</option>
                <option value="2nd Year Dropper">2nd Year Dropper</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Board
              </label>
              <select
                value={form.board}
                onChange={(e) => setForm({ ...form, board: e.target.value })}
                className={inputCls}
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="State Board">State Board</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Stream
              </label>
              <select
                value={form.stream}
                onChange={(e) => setForm({ ...form, stream: e.target.value })}
                className={inputCls}
              >
                <option value="Engineering (PCM)">Engineering (PCM)</option>
                <option value="Medical & Allied (PCB)">
                  Medical &amp; Allied (PCB)
                </option>
                <option value="Both (PCMB)">Both (PCMB)</option>
                <option value="Undecided">Undecided</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                10th Percentage
              </label>
              <input
                type="text"
                value={form.tenthPercentage}
                onChange={(e) =>
                  setForm({ ...form, tenthPercentage: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                12th Percentage
              </label>
              <input
                type="text"
                value={form.twelfthPercentage}
                onChange={(e) =>
                  setForm({ ...form, twelfthPercentage: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                School Name
              </label>
              <input
                type="text"
                value={form.schoolName}
                onChange={(e) =>
                  setForm({ ...form, schoolName: e.target.value })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-[#5C6B7F] mb-2">
              Preferred Entrance Examinations
            </span>
            <div className="flex flex-wrap gap-2">
              {EXAM_CHOICES.map((ex) => {
                const selected = form.preferredExams.includes(ex);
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
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3 rounded-full shadow-md transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile</span>
          </button>
        </div>
      </form>
    </StudentShell>
  );
}
