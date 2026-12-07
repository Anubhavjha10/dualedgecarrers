"use client";

import React, { useState } from "react";
import { Eye, Lock, Receipt, Search, ShieldAlert, X } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { Order, OrderStatus } from "@/lib/types/platform";

export default function AdminOrdersPage() {
  const { orders } = usePlatform();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === "All" || o.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.studentName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <AdminShell
      title="Orders & Payments"
      subtitle="Audit student orders, Razorpay transaction statuses, and refund logs."
    >
      <div className="space-y-6">
        {/* Strict Audited Payment Guardrail Notice */}
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Audited Payment Integrity Policy:</strong> Admins cannot
            manually mark an unverified demo/pending order as &ldquo;Payment
            Successful&rdquo; from the frontend UI. Payment status transitions
            require verified Razorpay webhook signatures and server-side audit
            logs.
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Order ID or student name..."
              className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "All" | OrderStatus)
            }
            className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm font-semibold"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Payment Successful">Payment Successful</option>
            <option value="Failed">Failed</option>
            <option value="Refunded">Refunded</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={
              orders.length === 0
                ? "No orders recorded yet"
                : "No orders match your search or status filter"
            }
            description={
              orders.length === 0
                ? "Student checkout transactions and Razorpay verification logs will appear here."
                : "Try clearing your search query or selecting All Statuses."
            }
          />
        ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-[#FAFCFF] border-b border-slate-200 text-xs font-bold uppercase text-[#5C6B7F]">
                <tr>
                  <th className="py-3.5 px-5">Order ID</th>
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-5">Purchased Items</th>
                  <th className="py-3.5 px-5">Amount</th>
                  <th className="py-3.5 px-5">Payment Status</th>
                  <th className="py-3.5 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FAFCFF]">
                    <td className="py-4 px-5 font-bold text-[#0D5EF4] whitespace-nowrap">
                      {ord.id}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#0B1C39]">
                      {ord.studentName}
                    </td>
                    <td className="py-4 px-5 text-xs text-[#5C6B7F] max-w-xs">
                      {ord.items.map((i) => i.title).join(", ")}
                    </td>
                    <td className="py-4 px-5 font-extrabold">
                      ₹{ord.totalAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-4 px-5">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1.5 rounded-full"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#05283B]/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold">
                Order Audit: {selectedOrder.id}
              </h3>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <p>
                <strong>Student:</strong> {selectedOrder.studentName}
              </p>
              <p>
                <strong>Gateway:</strong> {selectedOrder.payment.gateway}
              </p>
              <p>
                <strong>Backend Verified:</strong>{" "}
                {selectedOrder.payment.verifiedByBackend ? "Yes" : "No (Demo)"}
              </p>
              <p>
                <strong>Total:</strong> ₹
                {selectedOrder.totalAmount.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 p-3 flex items-center gap-2 text-xs text-[#5C6B7F]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                Manual payment approval disabled without audited Razorpay
                signature verification.
              </span>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
