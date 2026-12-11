"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Lock,
  Receipt,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { Order, OrderStatus } from "@/lib/types/platform";

function statusBadgeClasses(status: OrderStatus): string {
  switch (status) {
    case "Payment Successful":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "Pending":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "Failed":
      return "bg-rose-50 text-rose-700 border border-rose-200";
    case "Refunded":
    default:
      return "bg-slate-100 text-slate-700 border border-slate-200";
  }
}

export default function AdminOrdersPage() {
  const { orders, refreshAdminOrders } = usePlatform();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAdminOrders();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void refreshAdminOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedOrder(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedOrder]);

  const stats = useMemo(() => {
    const paid = orders.filter((o) => o.status === "Payment Successful");
    const pending = orders.filter((o) => o.status === "Pending");
    const revenue = paid.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    return {
      total: orders.length,
      paidCount: paid.length,
      pendingCount: pending.length,
      revenue,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === "All" || o.status === statusFilter;
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.studentName.toLowerCase().includes(q) ||
        o.items.some((i) => i.title.toLowerCase().includes(q)) ||
        (o.payment.razorpayPaymentId || "").toLowerCase().includes(q) ||
        (o.payment.razorpayOrderId || "").toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, query]);

  return (
    <AdminShell
      title="Orders & Payments"
      subtitle="Audit student orders, Razorpay transaction statuses, and purchased items."
    >
      <div className="space-y-6">
        {/* Live Revenue & Orders KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Total Orders</span>
              <Receipt className="w-4 h-4 text-[#0D5EF4]" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#0B1C39]">
              {stats.total}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Paid Orders</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-emerald-700">
              {stats.paidCount}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Pending Orders</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-amber-700">
              {stats.pendingCount}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C6B7F]">
              <span>Verified Revenue</span>
              <CreditCard className="w-4 h-4 text-[#0D5EF4]" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#0B1C39]">
              ₹{stats.revenue.toLocaleString("en-IN")}
            </div>
          </div>
        </div>

        {/* Search & Status Filter */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Order ID, student, item, or Razorpay ID..."
              className="w-full rounded-full bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "All" | OrderStatus)
              }
              className="rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#0B1C39]"
            >
              <option value="All">All Statuses</option>
              <option value="Payment Successful">Payment Successful</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => void handleRefresh()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs sm:text-sm font-bold px-4 py-2.5 transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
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
                ? "Student checkout transactions and Razorpay verification logs will appear here once students complete a purchase."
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
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5">Payment Status</th>
                    <th className="py-3.5 px-5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => setSelectedOrder(ord)}
                      className="hover:bg-[#FAFCFF] cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-5 font-bold text-[#0D5EF4] whitespace-nowrap">
                        {ord.id}
                      </td>
                      <td className="py-4 px-5 font-semibold text-[#0B1C39]">
                        {ord.studentName}
                      </td>
                      <td className="py-4 px-5 text-xs text-[#5C6B7F] max-w-xs truncate">
                        {ord.items.map((i) => i.title).join(", ")}
                      </td>
                      <td className="py-4 px-5 font-extrabold text-[#0B1C39] whitespace-nowrap">
                        ₹{ord.totalAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-4 px-5 text-xs text-[#5C6B7F] whitespace-nowrap">
                        {ord.createdAt}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadgeClasses(ord.status)}`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td
                        className="py-4 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] hover:bg-blue-100 px-3 py-1.5 rounded-full transition-colors"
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
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-[#0B1C39]">
                  Order Audit: {selectedOrder.id}
                </h3>
                <p className="text-xs text-[#5C6B7F]">
                  Recorded on {selectedOrder.createdAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0B1C39]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto clean-scrollbar space-y-4 text-sm">
              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-[#5C6B7F]">Student</span>
                  <span className="font-bold text-[#0B1C39]">
                    {selectedOrder.studentName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5C6B7F]">Status</span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${statusBadgeClasses(selectedOrder.status)}`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5C6B7F]">Verified by Backend</span>
                  <span className="font-bold text-[#0B1C39]">
                    {selectedOrder.payment.verifiedByBackend ? "Yes" : "No"}
                  </span>
                </div>
                {selectedOrder.payment.razorpayOrderId && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#5C6B7F]">Razorpay Order ID</span>
                    <span className="font-mono text-xs text-[#0B1C39]">
                      {selectedOrder.payment.razorpayOrderId}
                    </span>
                  </div>
                )}
                {selectedOrder.payment.razorpayPaymentId && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#5C6B7F]">Razorpay Payment ID</span>
                    <span className="font-mono text-xs text-[#0B1C39]">
                      {selectedOrder.payment.razorpayPaymentId}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-[#5C6B7F]">
                  Purchased Items ({selectedOrder.items.length})
                </span>
                <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100">
                  {selectedOrder.items.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                    >
                      <div className="min-w-0">
                        <span className="block font-bold text-[#0B1C39] truncate">
                          {item.title}
                        </span>
                        <span className="text-[11px] uppercase font-semibold text-[#0D5EF4]">
                          {item.itemType.replace("_", " ")}
                        </span>
                      </div>
                      <span className="font-bold text-[#0B1C39] shrink-0">
                        ₹{item.price.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-4 space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between text-[#5C6B7F]">
                  <span>Subtotal</span>
                  <span>₹{selectedOrder.subtotal.toLocaleString("en-IN")}</span>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>
                      Discount
                      {selectedOrder.couponCode
                        ? ` (${selectedOrder.couponCode})`
                        : ""}
                    </span>
                    <span>
                      -₹{selectedOrder.discountAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between font-extrabold text-[#0B1C39]">
                  <span>Total Paid</span>
                  <span>
                    ₹{selectedOrder.totalAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-100 p-3 flex items-center gap-2 text-xs text-[#5C6B7F]">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  Order status updates automatically upon verified payment confirmation.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
