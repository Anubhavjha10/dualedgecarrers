"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Info,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { Order } from "@/lib/types/platform";

export default function CheckoutPage() {
  const { cart, removeFromCart, coupons, createDemoCheckoutOrder } =
    usePlatform();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponFeedback, setCouponFeedback] = useState("");
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const subtotal = cart.reduce((sum, item) => sum + item.price, 0);
  const activeCoupon = appliedCouponCode
    ? coupons.find(
        (c) =>
          c.code.toUpperCase() === appliedCouponCode.toUpperCase() && c.isActive
      )
    : undefined;
  const discount = activeCoupon
    ? Math.round((subtotal * activeCoupon.discountPercent) / 100)
    : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const match = coupons.find((c) => c.code.toUpperCase() === code && c.isActive);
    if (!match) {
      setAppliedCouponCode("");
      setCouponFeedback("Invalid or inactive coupon code. Try DUALEDGE10 (Demo).");
      return;
    }
    setAppliedCouponCode(match.code);
    setCouponFeedback(
      `Applied ${match.code}: ${match.discountPercent}% demo discount.`
    );
  };

  const handlePlaceDemoOrder = () => {
    const order = createDemoCheckoutOrder(appliedCouponCode || undefined);
    if (order) {
      setCreatedOrder(order);
    }
  };

  return (
    <>
      <PageBanner
        title="Checkout"
        breadcrumbLabel="Checkout"
        subtitle="Review your selected courses, test papers, or bundles (Demo Checkout Flow — Razorpay backend pending)."
      />

      <section className="py-14 md:py-18 bg-[#FAFCFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Razorpay & Payment Safety Notice */}
          <div className="mb-8 rounded-2xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3 text-sm text-amber-950">
            <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Demo Checkout Flow — Razorpay Backend Verification Required
              </p>
              <p className="text-xs sm:text-sm text-amber-900 mt-0.5 leading-relaxed">
                This frontend is prepared for Razorpay checkout integration.
                Submitting here creates a <strong>Pending Demo Order</strong>{" "}
                only — it does not process real payments or mark orders as paid
                without verified Razorpay webhook confirmation from a secure
                backend.
              </p>
            </div>
          </div>

          {createdOrder ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-sm">
              <div className="mx-auto w-16 h-16 rounded-full bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-4">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-900">
                Status: {createdOrder.status} (Demo Order)
              </span>
              <h2 className="mt-3 text-2xl font-bold text-[#0B1C39]">
                Demo Order Created: {createdOrder.id}
              </h2>
              <p className="mt-2 text-sm text-[#5C6B7F] leading-relaxed">
                Your order summary for{" "}
                <strong>₹{createdOrder.totalAmount.toLocaleString("en-IN")}</strong>{" "}
                has been recorded as <strong>Pending</strong>. Paid items remain
                locked until verified payment confirmation is returned by the
                Razorpay backend.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-3.5">
                <Link
                  href="/student/orders"
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors"
                >
                  <span>View Order History</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/test-papers"
                  className="inline-flex items-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-sm font-bold px-6 py-3 rounded-full transition-colors"
                >
                  <span>Try Free Mock Tests</span>
                </Link>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h2 className="text-xl font-bold text-[#0B1C39]">
                Your Cart is Empty
              </h2>
              <p className="mt-2 text-sm text-[#5C6B7F]">
                Browse our Courses &amp; Packages or Paid Test Papers to add
                items to checkout.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-sm font-bold px-6 py-3 rounded-full"
                >
                  <span>Explore Courses</span>
                </Link>
                <Link
                  href="/test-papers"
                  className="inline-flex items-center gap-2 bg-[#EFF7FF] text-[#0D5EF4] text-sm font-bold px-6 py-3 rounded-full"
                >
                  <span>Browse Test Papers</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Cart Items & Coupon */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-6">
                <h2 className="text-xl font-bold text-[#0B1C39] pb-4 border-b border-slate-100">
                  Order Items ({cart.length})
                </h2>

                <div className="divide-y divide-slate-100">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4] mb-1">
                          {item.itemType.replace("_", " ")}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-[#0B1C39]">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-base font-extrabold text-[#0B1C39]">
                          ₹{item.price.toLocaleString("en-IN")}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.title}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupon Code */}
                <div className="pt-4 border-t border-slate-100">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#5C6B7F] mb-2">
                    Apply Coupon Code (Demo codes: DUALEDGE10, EARLYEDGE20)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2.5 text-sm uppercase focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="bg-[#0B1C39] hover:bg-[#0D5EF4] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                  {couponFeedback && (
                    <p className="mt-2 text-xs font-semibold text-[#0D5EF4]">
                      {couponFeedback}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Summary & Demo Razorpay Checkout */}
              <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-5">
                <h3 className="text-lg font-bold text-[#0B1C39] pb-3 border-b border-slate-100">
                  Order Summary
                </h3>

                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between text-[#5C6B7F]">
                    <dt>Subtotal</dt>
                    <dd className="font-semibold text-[#0B1C39]">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </dd>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Coupon ({appliedCouponCode})</dt>
                      <dd className="font-bold">
                        -₹{discount.toLocaleString("en-IN")}
                      </dd>
                    </div>
                  )}
                  <div className="pt-3 border-t border-slate-100 flex justify-between text-base font-extrabold text-[#0B1C39]">
                    <dt>Total Payable</dt>
                    <dd>₹{total.toLocaleString("en-IN")}</dd>
                  </div>
                </dl>

                <div className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-4 space-y-2 text-xs text-[#5C6B7F]">
                  <div className="flex items-center gap-2 font-bold text-[#0B1C39]">
                    <CreditCard className="w-4 h-4 text-[#0D5EF4]" />
                    <span>Razorpay Gateway (Architecture Ready)</span>
                  </div>
                  <p>
                    In production, clicking checkout initializes a signed
                    Razorpay order ID via secure backend API and verifies
                    signature before unlocking paid items.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handlePlaceDemoOrder}
                  className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                >
                  <AlertCircle className="w-4 h-4" />
                  <span>Create Pending Demo Order</span>
                </button>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
