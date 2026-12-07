"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Save } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentSettingsPage() {
  const { currentUser, studentProfile } = usePlatform();
  const [whatsappAlerts, setWhatsappAlerts] = useState(true);
  const [examReminders, setExamReminders] = useState(true);
  const [saved, setSaved] = useState(false);

  return (
    <StudentShell
      title="Settings"
      subtitle="Manage alert preferences and review your Student Portal account configuration."
    >
      <div className="max-w-3xl space-y-6">
        {saved && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="w-5 h-5" />
            <span>Notification preferences updated for this session.</span>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
            Account &amp; Security
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-[#5C6B7F] block">Account Role</span>
              <span className="font-bold text-[#0B1C39] capitalize">
                {currentUser ? currentUser.role : "Not Signed In"}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#5C6B7F] block">
                Registered Email
              </span>
              <span className="font-bold text-[#0B1C39]">
                {currentUser?.email ?? studentProfile.email}
              </span>
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/forgot-password"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-4 py-2.5 rounded-full hover:bg-blue-100"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Request Password Reset</span>
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
            Alert Preferences
          </h2>

          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[#0B1C39]">
                WhatsApp Admission &amp; Counseling Alerts
              </p>
              <p className="text-xs text-[#5C6B7F]">
                Receive form deadlines, correction windows, and counseling round
                notifications.
              </p>
            </div>
            <input
              type="checkbox"
              checked={whatsappAlerts}
              onChange={(e) => setWhatsappAlerts(e.target.checked)}
              className="w-5 h-5 accent-[#0D5EF4]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[#0B1C39]">
                Mock Test &amp; Result Updates
              </p>
              <p className="text-xs text-[#5C6B7F]">
                Notify when new free or series test papers are published.
              </p>
            </div>
            <input
              type="checkbox"
              checked={examReminders}
              onChange={(e) => setExamReminders(e.target.checked)}
              className="w-5 h-5 accent-[#0D5EF4]"
            />
          </label>

          <div className="pt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSaved(true);
                setTimeout(() => setSaved(false), 2500);
              }}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full"
            >
              <Save className="w-4 h-4" />
              <span>Save Preferences</span>
            </button>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
