"use client";

import React, { useEffect, useState } from "react";
import { IndianRupee, Loader2, Save, ShieldCheck } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import ChangePasswordCard from "@/components/auth/ChangePasswordCard";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  getFormFeesApi,
  updateFormFeesApi,
} from "@/lib/services/platform-api";
import { BRAND } from "@/lib/site-data";

export default function AdminSettingsPage() {
  const { currentUser } = usePlatform();
  const [admissionFormFee, setAdmissionFormFee] = useState<string>("0");
  const [profilingFormFee, setProfilingFormFee] = useState<string>("0");
  const [loadingFees, setLoadingFees] = useState(true);
  const [savingFees, setSavingFees] = useState(false);
  const [feeMessage, setFeeMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    getFormFeesApi()
      .then((data) => {
        if (!active) return;
        setAdmissionFormFee(String(data.admissionFormFee ?? 0));
        setProfilingFormFee(String(data.profilingFormFee ?? 0));
      })
      .catch(() => {
        if (!active) return;
        setFeeMessage({
          type: "error",
          text: "Could not load form fees from backend. Make sure the /api/v1/form-fees endpoint is active.",
        });
      })
      .finally(() => {
        if (active) setLoadingFees(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveFees = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeeMessage(null);
    const admFee = Math.max(0, Number(admissionFormFee) || 0);
    const profFee = Math.max(0, Number(profilingFormFee) || 0);

    setSavingFees(true);
    try {
      const updated = await updateFormFeesApi({
        admissionFormFee: admFee,
        profilingFormFee: profFee,
      });
      setAdmissionFormFee(String(updated.admissionFormFee ?? admFee));
      setProfilingFormFee(String(updated.profilingFormFee ?? profFee));
      setFeeMessage({
        type: "success",
        text: "Form fees updated successfully.",
      });
    } catch (err) {
      setFeeMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to update form fees.",
      });
    } finally {
      setSavingFees(false);
    }
  };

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

        <form
          onSubmit={handleSaveFees}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2 pb-3 border-b border-slate-100">
            <IndianRupee className="w-5 h-5 text-[#0D5EF4]" />
            <span>Form Fee Configuration</span>
          </h2>
          <p className="text-xs text-[#5C6B7F]">
            Set the fee (in ₹) required before students can submit admission or
            profiling forms. Set to <strong>0</strong> to keep a form free.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admissionFormFee"
                className="block text-xs font-semibold text-[#0B1C39] mb-1.5"
              >
                Admission Form Fee (₹)
              </label>
              <input
                id="admissionFormFee"
                type="number"
                min={0}
                step={1}
                disabled={loadingFees || savingFees}
                value={admissionFormFee}
                onChange={(e) => setAdmissionFormFee(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/20 focus:border-[#0D5EF4] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="profilingFormFee"
                className="block text-xs font-semibold text-[#0B1C39] mb-1.5"
              >
                Profiling / Enquiry Form Fee (₹)
              </label>
              <input
                id="profilingFormFee"
                type="number"
                min={0}
                step={1}
                disabled={loadingFees || savingFees}
                value={profilingFormFee}
                onChange={(e) => setProfilingFormFee(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1C39] focus:outline-none focus:ring-2 focus:ring-[#0D5EF4]/20 focus:border-[#0D5EF4] disabled:bg-slate-50"
              />
            </div>
          </div>

          {feeMessage && (
            <p
              className={`text-xs font-medium px-3 py-2 rounded-lg ${
                feeMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-800 border border-amber-200"
              }`}
            >
              {feeMessage.text}
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={loadingFees || savingFees}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D5EF4] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B4FD1] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {savingFees ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{savingFees ? "Saving..." : "Save Form Fees"}</span>
            </button>
          </div>
        </form>

        <ChangePasswordCard />
      </div>
    </AdminShell>
  );
}
