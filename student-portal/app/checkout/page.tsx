"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileText,
  Loader2,
  LogIn,
  PlayCircle,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Trash2,
  UserPlus,
} from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import { usePlatform } from "@/lib/context/PlatformContext";
import {
  createOrderApi,
  createRazorpayOrderApi,
  validateCouponApi,
  verifyRazorpayPaymentApi,
} from "@/lib/services/platform-api";
import type { Order } from "@/lib/types/platform";
import { mainSiteHref } from "@/lib/config/portal-config";

interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailurePayload {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    callback: (response: RazorpayFailurePayload) => void
  ) => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessPayload) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CheckoutPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addTestId = searchParams.get("addTestId")?.trim() ?? "";
  const rawReturnTo = searchParams.get("returnTo") ?? "";
  const safeReturnTo =
    rawReturnTo.startsWith("/test-papers/") && !rawReturnTo.startsWith("//")
      ? rawReturnTo
      : "";
  const {
    cart,
    addToCart,
    removeFromCart,
    clearCart,
    coupons,
    courses,
    testPapers,
    testSeries,
    packages,
    currentUser,
    authHydrated,
    logout,
    studentProfile,
    refreshStudentOrders,
    isItemPurchased,
  } = usePlatform();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [validatedDiscountPercent, setValidatedDiscountPercent] = useState(0);
  const [couponFeedback, setCouponFeedback] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutNotice, setCheckoutNotice] = useState("");
  const [alreadyOwnedTestHref, setAlreadyOwnedTestHref] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const processedAddTestIdRef = useRef<string | null>(null);

  // Handle Main Website / direct Paid Test add-to-cart intent (?addTestId=...)
  useEffect(() => {
    if (!authHydrated || !addTestId) return;
    if (processedAddTestIdRef.current === addTestId) return;
    processedAddTestIdRef.current = addTestId;

    const targetTest = testPapers.find(
      (t) => t.id === addTestId && t.isPublished && !t.isArchived
    );
    if (!targetTest) {
      setCheckoutNotice(
        "The selected test paper could not be found or is no longer available."
      );
      router.replace("/checkout");
      return;
    }

    const isPaidTest = !targetTest.isFree || Number(targetTest.price ?? 0) > 0;
    if (!isPaidTest) {
      setCheckoutNotice(
        "Free and demo tests do not require checkout. Enroll directly from Test Papers."
      );
      router.replace("/checkout");
      return;
    }

    if (
      currentUser &&
      isItemPurchased("test_paper", targetTest.id, targetTest.title)
    ) {
      setCheckoutNotice(
        `You have already purchased "${targetTest.title}". You can start attempting it immediately.`
      );
      setAlreadyOwnedTestHref(`/test-papers/${targetTest.slug}`);
      router.replace("/checkout");
      return;
    }

    addToCart({
      id: targetTest.id,
      itemType: "test_paper",
      title: targetTest.title,
      price: targetTest.price,
      details: `${targetTest.examCategory}${targetTest.examYear ? ` (${targetTest.examYear})` : ""} • ${targetTest.totalQuestions} Qs • ${targetTest.durationMinutes} min`,
    });
    setCheckoutNotice("");
    setAlreadyOwnedTestHref("");
    router.replace("/checkout");
  }, [
    authHydrated,
    addTestId,
    testPapers,
    currentUser,
    isItemPurchased,
    addToCart,
    router,
  ]);

  // Resolve authoritative catalog metadata & pricing so stale/tampered localStorage values cannot override prices
  const resolvedCart = useMemo(() => {
    return cart.map((item) => {
      if (item.itemType === "test_paper") {
        const paper = testPapers.find((t) => t.id === item.id);
        if (paper) {
          const isPaid = !paper.isFree || Number(paper.price ?? 0) > 0;
          return {
            ...item,
            title: paper.title,
            price: isPaid ? paper.price : item.price,
            details:
              item.details ||
              `${paper.examCategory}${paper.examYear ? ` (${paper.examYear})` : ""} • ${paper.totalQuestions} Qs • ${paper.durationMinutes} min`,
            catalogValid: isPaid && paper.isPublished && !paper.isArchived,
          };
        }
      }
      if (item.itemType === "course") {
        const course = courses.find((c) => c.id === item.id);
        if (course) {
          return {
            ...item,
            title: course.title,
            price: course.discountedPrice,
            thumbnail: course.thumbnail || item.thumbnail,
            details:
              item.details ||
              `${course.category} • ${course.duration} • ${course.testPapersCount} Test Papers`,
            catalogValid: course.isPublished && !course.isArchived,
          };
        }
      }
      if (item.itemType === "test_series") {
        const bundle = testSeries.find((s) => s.id === item.id);
        if (bundle) {
          return {
            ...item,
            title: bundle.title,
            price: bundle.discountedPrice,
            details:
              item.details ||
              `${bundle.category} • ${bundle.testPaperIds.length} Test Papers`,
            catalogValid: bundle.isPublished,
          };
        }
      }
      if (item.itemType === "package") {
        const pkg = packages.find((p) => p.id === item.id);
        if (pkg) {
          return {
            ...item,
            title: pkg.title,
            price: pkg.discountedPrice,
            details:
              item.details ||
              `${pkg.duration} • ${pkg.includedCourseIds.length} Courses • ${pkg.includedTestIds.length} Tests`,
            catalogValid: pkg.isPublished,
          };
        }
      }
      return { ...item, catalogValid: true };
    });
  }, [cart, testPapers, courses, testSeries, packages]);

  const subtotal = resolvedCart.reduce((sum, item) => sum + item.price, 0);
  const localMatch = appliedCouponCode
    ? coupons.find(
        (c) =>
          c.code.toUpperCase() === appliedCouponCode.toUpperCase() && c.isActive
      )
    : undefined;
  const effectivePercent =
    validatedDiscountPercent > 0
      ? validatedDiscountPercent
      : localMatch?.discountPercent ?? 0;
  const discount =
    appliedCouponCode && effectivePercent > 0
      ? Math.round((subtotal * effectivePercent) / 100)
      : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    try {
      const res = await validateCouponApi({ code, subtotal });
      if (res.valid) {
        setAppliedCouponCode(res.code);
        setValidatedDiscountPercent(res.discountPercent);
        setCouponFeedback(res.message);
      } else {
        setAppliedCouponCode("");
        setValidatedDiscountPercent(0);
        setCouponFeedback(res.message || "Invalid or inactive coupon code.");
      }
    } catch {
      const match = coupons.find(
        (c) => c.code.toUpperCase() === code && c.isActive
      );
      if (!match) {
        setAppliedCouponCode("");
        setValidatedDiscountPercent(0);
        setCouponFeedback("Invalid or inactive coupon code.");
      } else {
        setAppliedCouponCode(match.code);
        setValidatedDiscountPercent(match.discountPercent);
        setCouponFeedback(
          `Applied ${match.code}: ${match.discountPercent}% discount.`
        );
      }
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRazorpayCheckout = async () => {
    if (resolvedCart.length === 0 || isProcessing) return;
    if (!currentUser || currentUser.role !== "student") {
      setCheckoutError(
        currentUser?.role === "admin"
          ? "Admin accounts cannot make purchases. Please switch to a Student account."
          : "Please sign in or create a student account before paying so your purchased tests & courses stay linked to your account."
      );
      return;
    }
    const invalidCatalogItems = resolvedCart.filter((i) => !i.catalogValid);
    if (invalidCatalogItems.length > 0) {
      setCheckoutError(
        `One or more items are unavailable for paid purchase: ${invalidCatalogItems.map((i) => i.title).join(", ")}.`
      );
      return;
    }
    const alreadyOwned = resolvedCart.filter((item) =>
      isItemPurchased(item.itemType, item.id, item.title)
    );
    if (alreadyOwned.length > 0) {
      setCheckoutError(
        `Already purchased: ${alreadyOwned.map((i) => i.title).join(", ")}. Remove purchased items before paying.`
      );
      return;
    }
    setCheckoutError("");

    const amountInPaise = Math.round(total * 100);
    if (amountInPaise < 100) {
      setCheckoutError("Minimum payable amount for Razorpay checkout is ₹1.");
      return;
    }

    setIsProcessing(true);
    try {
      const scriptLoaded = await loadRazorpayCheckoutScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Unable to load Razorpay Checkout SDK. Please check your internet connection."
        );
      }

      // Step 1: Persist Order in Spring Boot PostgreSQL before opening Razorpay
      const createdBackendOrder = await createOrderApi({
        userId: currentUser.id,
        ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
        discountAmount: discount,
        items: resolvedCart.map((item) => ({
          itemType: item.itemType,
          itemId: item.id,
          title: item.title,
          price: item.price,
        })),
      });

      const backendOrderId = createdBackendOrder?.id;
      if (!backendOrderId) {
        throw new Error("Server did not return a valid order ID.");
      }

      // Step 2: Create Razorpay order linked to backendOrderId
      const orderRes = await createRazorpayOrderApi({
        amount: amountInPaise,
        currency: "INR",
        receipt: `rcpt_${Date.now()}`,
        orderId: backendOrderId,
      });

      const rzp = new window.Razorpay({
        key: orderRes.key_id,
        amount: orderRes.amount,
        currency: orderRes.currency,
        name: "Dual Edge Careers",
        description: resolvedCart
          .map((item) => item.title)
          .join(", ")
          .slice(0, 200),
        order_id: orderRes.order_id,
        prefill: {
          name: currentUser?.fullName || studentProfile.fullName || undefined,
          email: currentUser?.email || studentProfile.email || undefined,
          contact: currentUser?.mobile || studentProfile.mobile || undefined,
        },
        theme: {
          color: "#0D5EF4",
        },
        handler: async (paymentResponse) => {
          try {
            // Step 3: Verify payment signature and mark order PAID on backend
            const verifyRes = await verifyRazorpayPaymentApi({
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              orderId: backendOrderId,
            });

            if (!verifyRes.verified) {
              throw new Error(
                verifyRes.message || "Payment signature verification failed."
              );
            }

            // Refresh student's verified orders from PostgreSQL to unlock purchased items
            const { matchedOrder } = await refreshStudentOrders(backendOrderId);
            const fallbackSummary: Order = {
              id: createdBackendOrder.orderNumber || backendOrderId,
              studentId: currentUser.id,
              studentName: currentUser.fullName,
              items: resolvedCart.map(({ id, itemType, title, price }) => ({
                id,
                itemType,
                title,
                price,
              })),
              subtotal,
              discountAmount: discount,
              totalAmount: total,
              couponCode: appliedCouponCode || undefined,
              status: "Payment Successful",
              payment: {
                id: verifyRes.razorpay_payment_id,
                orderId: createdBackendOrder.orderNumber || backendOrderId,
                gateway: "razorpay",
                razorpayOrderId: verifyRes.razorpay_order_id,
                razorpayPaymentId: verifyRes.razorpay_payment_id,
                amount: total,
                status: "Payment Successful",
                verifiedByBackend: true,
                createdAt: new Date().toISOString().split("T")[0],
              },
              createdAt: new Date().toISOString().split("T")[0],
              isDemoOrder: false,
            };

            clearCart();
            setCreatedOrder(matchedOrder ?? fallbackSummary);
          } catch (verifyErr) {
            setCheckoutError(
              verifyErr instanceof Error
                ? verifyErr.message
                : "Payment verification failed on server."
            );
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
      });

      rzp.on("payment.failed", (failure) => {
        setCheckoutError(
          failure.error?.description ||
            failure.error?.reason ||
            "Payment failed in Razorpay checkout."
        );
        setIsProcessing(false);
      });

      rzp.open();
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Unable to initialize checkout right now. Please try again shortly."
      );
      setIsProcessing(false);
    }
  };

  return (
    <>
      <PageBanner
        title="Checkout"
        breadcrumbLabel="Checkout"
        subtitle="Complete your enrollment or test-paper purchase securely via Razorpay."
      />

      <section className="py-14 md:py-18 bg-[#FAFCFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {checkoutNotice && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-950">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span className="font-semibold">{checkoutNotice}</span>
              </div>
              {alreadyOwnedTestHref && (
                <Link
                  href={alreadyOwnedTestHref}
                  className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2 rounded-full transition-colors"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>Start Test</span>
                </Link>
              )}
            </div>
          )}

          {createdOrder ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-sm">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                Status: {createdOrder.status}
              </span>
              {(() => {
                const hasTestItems = createdOrder.items.some(
                  (it) =>
                    it.itemType === "test_paper" ||
                    it.itemType === "test_series"
                );
                const hasCourseItems = createdOrder.items.some(
                  (it) => it.itemType === "course" || it.itemType === "package"
                );
                return (
                  <>
                    <h2 className="mt-3 text-2xl font-bold text-[#0B1C39]">
                      {hasTestItems
                        ? "Payment Successful! Your test has been unlocked."
                        : `Payment Verified: ${createdOrder.id}`}
                    </h2>
                    <p className="mt-2 text-sm text-[#5C6B7F] leading-relaxed">
                      Order <strong>{createdOrder.id}</strong> for{" "}
                      <strong>
                        ₹{createdOrder.totalAmount.toLocaleString("en-IN")}
                      </strong>{" "}
                      has been confirmed via Razorpay.
                      {hasTestItems && hasCourseItems
                        ? " Both your course enrollments and paid test access are now active."
                        : hasCourseItems
                          ? " Your course enrollment is now active."
                          : ""}
                    </p>
                  </>
                );
              })()}
              {createdOrder.payment.razorpayPaymentId && (
                <div className="mt-4 inline-block text-left rounded-xl bg-[#FAFCFF] border border-slate-200 px-4 py-3 text-xs text-[#5C6B7F] space-y-1">
                  <div>
                    <strong className="text-[#0B1C39]">Razorpay Order ID:</strong>{" "}
                    {createdOrder.payment.razorpayOrderId}
                  </div>
                  <div>
                    <strong className="text-[#0B1C39]">Razorpay Payment ID:</strong>{" "}
                    {createdOrder.payment.razorpayPaymentId}
                  </div>
                </div>
              )}

              {(() => {
                const isVerifiedOrder =
                  createdOrder.status === "Payment Successful" &&
                  createdOrder.payment.verifiedByBackend;
                const purchasedPapers = createdOrder.items
                  .filter((it) => it.itemType === "test_paper")
                  .map((it) =>
                    testPapers.find(
                      (t) =>
                        t.id === it.id ||
                        t.title.trim().toLowerCase() ===
                          it.title.trim().toLowerCase()
                    )
                  )
                  .filter((p): p is NonNullable<typeof p> => Boolean(p));
                const firstPaperHref =
                  (purchasedPapers[0]
                    ? `/test-papers/${purchasedPapers[0].slug}`
                    : "") || safeReturnTo;
                const hasCourseItems = createdOrder.items.some(
                  (it) => it.itemType === "course" || it.itemType === "package"
                );
                const hasSeriesItems = createdOrder.items.some(
                  (it) => it.itemType === "test_series"
                );

                return (
                  <div className="mt-7 flex flex-wrap justify-center gap-3.5">
                    {isVerifiedOrder && firstPaperHref && (
                      <Link
                        href={firstPaperHref}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-6 py-3 rounded-full shadow-md shadow-emerald-600/20 transition-colors"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>Start Test</span>
                      </Link>
                    )}
                    {isVerifiedOrder && !firstPaperHref && hasSeriesItems && (
                      <Link
                        href="/student/my-tests"
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-6 py-3 rounded-full shadow-md shadow-emerald-600/20 transition-colors"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>Go to My Tests</span>
                      </Link>
                    )}
                    {isVerifiedOrder && hasCourseItems && (
                      <Link
                        href="/student/courses"
                        className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors"
                      >
                        <span>Go to My Courses</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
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
                      <span>Access Test Papers</span>
                    </Link>
                  </div>
                );
              })()}
            </div>
          ) : resolvedCart.length === 0 ? (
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
                  Order Items ({resolvedCart.length})
                </h2>

                <div className="divide-y divide-slate-100">
                  {resolvedCart.map((item) => (
                    <div
                      key={`${item.itemType}-${item.id}`}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {item.thumbnail ? (
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200/80">
                            <Image
                              src={item.thumbnail}
                              alt={item.title}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] text-[#0D5EF4] flex items-center justify-center shrink-0">
                            <FileText className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#EFF7FF] text-[#0D5EF4] mb-1">
                            {item.itemType.replace("_", " ")}
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-[#0B1C39] truncate">
                            {item.title}
                          </h3>
                          {item.details && (
                            <p className="text-xs text-[#5C6B7F] mt-0.5 truncate">
                              {item.details}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-base font-extrabold text-[#0B1C39]">
                          ₹{item.price.toLocaleString("en-IN")}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id, item.itemType)}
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
                    Apply Coupon Code (Codes: DUALEDGE10, EARLYEDGE20)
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
                      disabled={validatingCoupon}
                      onClick={() => void handleApplyCoupon()}
                      className="bg-[#0B1C39] hover:bg-[#0D5EF4] disabled:opacity-60 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition-colors"
                    >
                      {validatingCoupon ? "Checking..." : "Apply"}
                    </button>
                  </div>
                  {couponFeedback && (
                    <p className="mt-2 text-xs font-semibold text-[#0D5EF4]">
                      {couponFeedback}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Summary & Razorpay Checkout */}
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
                    <span>Secure Online Payment</span>
                  </div>
                  <p>
                    Pay securely via UPI, Cards, NetBanking, or Wallets. Your
                    enrolled courses and test papers unlock immediately after
                    payment confirmation.
                  </p>
                </div>

                {checkoutError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2 text-xs font-semibold text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                {!authHydrated ? (
                  <div className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-4 text-xs font-semibold text-[#5C6B7F] flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0D5EF4]" />
                    <span>Checking account session...</span>
                  </div>
                ) : !currentUser ? (
                  <div className="rounded-2xl bg-[#EFF7FF] border border-blue-200 p-4 space-y-3">
                    <div className="text-xs font-bold text-[#0B1C39]">
                      Sign in required to save &amp; unlock purchases
                    </div>
                    <p className="text-xs text-[#5C6B7F] leading-relaxed">
                      Log in or register first so your test papers, courses, and payment receipts stay permanently linked to your student account.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <Link
                        href={`/login?redirect=${encodeURIComponent(
                          safeReturnTo
                            ? `/checkout?returnTo=${safeReturnTo}`
                            : "/checkout"
                        )}`}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-4 rounded-full transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Sign In to Pay</span>
                      </Link>
                      <Link
                        href={`/signup?redirect=${encodeURIComponent(
                          safeReturnTo
                            ? `/checkout?returnTo=${safeReturnTo}`
                            : "/checkout"
                        )}`}
                        className="inline-flex items-center justify-center gap-1.5 bg-white border border-slate-200 hover:border-[#0D5EF4] text-[#0B1C39] text-xs font-bold py-2.5 px-4 rounded-full transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#0D5EF4]" />
                        <span>Create Account</span>
                      </Link>
                    </div>
                  </div>
                ) : currentUser.role !== "student" ? (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                      <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>Signed in as Admin — Student Account Required</span>
                    </div>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      Only student accounts can purchase test papers, courses, or packages. Your cart items are saved — switch to a student login to pay.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          router.push(
                            `/login?redirect=${encodeURIComponent(
                              safeReturnTo
                                ? `/checkout?returnTo=${safeReturnTo}`
                                : "/checkout"
                            )}`
                          );
                        }}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-4 rounded-full transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Switch to Student Login</span>
                      </button>
                      <a
                        href={mainSiteHref("/admin/dashboard")}
                        className="inline-flex items-center justify-center gap-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-bold py-2.5 px-4 rounded-full transition-colors"
                      >
                        <span>Back to Admin Panel</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-950">
                      Purchasing as{" "}
                      <strong>{currentUser.fullName}</strong> (
                      {currentUser.email || currentUser.mobile})
                    </div>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={handleRazorpayCheckout}
                      className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Processing Checkout...</span>
                        </>
                      ) : currentUser.role !== "student" ? (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                      <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>Signed in as Admin — Student Account Required</span>
                    </div>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      Only student accounts can purchase test papers, courses, or packages. Your cart items are saved — switch to a student login to pay.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          router.push(
                            `/login?redirect=${encodeURIComponent(
                              safeReturnTo
                                ? `/checkout?returnTo=${safeReturnTo}`
                                : "/checkout"
                            )}`
                          );
                        }}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold py-2.5 px-4 rounded-full transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Switch to Student Login</span>
                      </button>
                      <a
                        href={mainSiteHref("/admin/dashboard")}
                        className="inline-flex items-center justify-center gap-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-bold py-2.5 px-4 rounded-full transition-colors"
                      >
                        <span>Back to Admin Panel</span>
                      </a>
                    </div>
                  </div>
                ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          <span>
                            Pay ₹{total.toLocaleString("en-IN")} with Razorpay
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6 text-sm font-semibold text-[#5C6B7F]">
          Loading checkout...
        </div>
      }
    >
      <CheckoutPageInner />
    </Suspense>
  );
}
