"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { BackendIntegrationConfig } from "@/lib/services/backend-adapters";

export default function AdminSettingsPage() {
  return (
    <AdminShell
      title="Platform Settings & Integration Status"
      subtitle="Review future backend integration readiness for Firebase Auth, Firestore, and Razorpay."
    >
      <div className="max-w-3xl space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2 pb-3 border-b border-slate-100">
            <ShieldCheck className="w-5 h-5 text-[#0D5EF4]" />
            <span>Backend Integration Contracts</span>
          </h2>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Authentication Provider</dt>
              <dd className="font-bold text-[#0B1C39]">
                {BackendIntegrationConfig.authProvider}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Database Provider</dt>
              <dd className="font-bold text-[#0B1C39]">
                {BackendIntegrationConfig.databaseProvider}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Payment Gateway</dt>
              <dd className="font-bold text-[#0B1C39]">
                {BackendIntegrationConfig.paymentGateway}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[#5C6B7F]">Backend Active</dt>
              <dd className="font-bold text-amber-700">
                {BackendIntegrationConfig.isBackendConfigured
                  ? "Configured"
                  : "Frontend Prototype Mode (Not Connected)"}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </AdminShell>
  );
}
