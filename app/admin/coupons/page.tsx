"use client";

import React, { useState } from "react";
import { Plus, Tag } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function AdminCouponsPage() {
  const { coupons, upsertCoupon } = usePlatform();
  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(15);
  const [description, setDescription] = useState("");
  const [expiryDate, setExpiryDate] = useState("2027-03-31");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    upsertCoupon({
      id: `cpn-${Date.now()}`,
      code: code.trim().toUpperCase(),
      discountPercent,
      description: description || `${discountPercent}% discount code`,
      isActive: true,
      expiryDate,
    });
    setCode("");
    setDescription("");
  };

  return (
    <AdminShell
      title="Coupons Management"
      subtitle="Create and toggle discount coupons usable in the Demo Checkout flow."
    >
      <div className="space-y-6">
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g., MERIT15"
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Discount %
            </label>
            <input
              type="number"
              min={1}
              max={90}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(Number(e.target.value) || 10)}
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full"
          >
            <Plus className="w-4 h-4" />
            <span>Add Coupon</span>
          </button>
        </form>

        {coupons.length === 0 ? (
          <EmptyState
            compact
            icon={Tag}
            title="No discount coupons created yet"
            description="Use the form above to add a promotional coupon code usable at checkout."
          />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0D5EF4]">
                    <Tag className="w-4 h-4" />
                    {c.code}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                    {c.discountPercent}% OFF
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#5C6B7F]">{c.description}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Expires: {c.expiryDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => upsertCoupon({ ...c, isActive: !c.isActive })}
                className={`w-full py-2 rounded-full text-xs font-bold ${
                  c.isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {c.isActive ? "Active (Click to Pause)" : "Inactive (Click to Enable)"}
              </button>
            </div>
          ))}
        </div>
        )}
      </div>
    </AdminShell>
  );
}
