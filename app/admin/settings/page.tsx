"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import ChangePasswordCard from "@/components/auth/ChangePasswordCard";
import { usePlatform } from "@/lib/context/PlatformContext";
import { BRAND } from "@/lib/site-data";

export default function AdminSettingsPage() {
  const { currentUser } = usePlatform();

  return (
    <AdminShell
      title="Platform Settings"
      subtitle="Overview of DualEdge Careers portal configuration and support channels."
    >
      <div className="max-w-3xl space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2 pb-3 border-b border-slate-100">
            <ShieldCheck className="w-5 h-5 text-[#0D5EF4]" />
            <span>Portal Configuration</span>
          </h2>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Organization</dt>
              <dd className="font-bold text-[#0B1C39]">{BRAND.name}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Website</dt>
              <dd className="font-bold text-[#0B1C39]">{BRAND.website}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Primary Helpline</dt>
              <dd className="font-bold text-[#0B1C39]">
                {BRAND.helplines[0]?.display}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Signed-In Account</dt>
              <dd className="font-bold text-[#0B1C39]">
                {currentUser?.email ?? "Admin Session"}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Payment Gateway</dt>
              <dd className="font-bold text-emerald-700">Razorpay (Active)</dd>
            </div>
          </dl>
        </div>

        <ChangePasswordCard />
      </div>
    </AdminShell>
  );
}
