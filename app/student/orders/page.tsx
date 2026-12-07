"use client";

import React from "react";
import Link from "next/link";
import { Info, Receipt } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { OrderStatus } from "@/lib/types/platform";

const STATUS_BADGE: Record<OrderStatus, string> = {
  Pending: "bg-amber-100 text-amber-900",
  "Payment Successful": "bg-emerald-100 text-emerald-800",
  Failed: "bg-rose-100 text-rose-800",
  Refunded: "bg-slate-200 text-slate-700",
};

export default function StudentOrdersPage() {
  const { orders } = usePlatform();

  return (
    <StudentShell
      title="Orders & Payments"
      subtitle="View your checkout history, payment verification statuses, and purchased items."
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] px-5 py-4 flex items-start gap-3 text-xs sm:text-sm text-[#0B1C39]">
          <Info className="w-5 h-5 text-[#0D5EF4] shrink-0 mt-0.5" />
          <span>
            <strong>Razorpay Integration Pending:</strong> Orders placed via
            Demo Checkout remain in <strong>Pending</strong> state until
            verified backend Razorpay webhook confirmation is enabled.
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#0D5EF4]" />
              <span>Order History ({orders.length})</span>
            </h2>
            <Link
              href="/checkout"
              className="text-xs font-bold text-[#0D5EF4] hover:underline"
            >
              Go to Cart / Checkout →
            </Link>
          </div>

          {orders.length === 0 ? (
            <EmptyState
              compact
              icon={Receipt}
              title="No orders placed yet"
              description="Your course enrollments and test paper purchases will appear here after checkout."
              action={{ label: "Browse Courses", href: "/courses" }}
              className="border-0 rounded-none"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  <tr>
                    <th className="py-3.5 px-5">Order ID</th>
                    <th className="py-3.5 px-5">Items</th>
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5">Amount</th>
                    <th className="py-3.5 px-5">Order Status</th>
                    <th className="py-3.5 px-5">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#FAFCFF]">
                      <td className="py-4 px-5 font-bold text-[#0D5EF4] whitespace-nowrap">
                        {ord.id}
                      </td>
                      <td className="py-4 px-5 text-[#0B1C39]">
                        {ord.items.map((i) => i.title).join(", ")}
                      </td>
                      <td className="py-4 px-5 text-[#5C6B7F] whitespace-nowrap">
                        {ord.createdAt}
                      </td>
                      <td className="py-4 px-5 font-extrabold text-[#0B1C39]">
                        ₹{ord.totalAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            STATUS_BADGE[ord.status]
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-xs text-[#5C6B7F]">
                        {ord.payment.verifiedByBackend
                          ? "Backend Verified"
                          : "Pending Backend Verification"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
