"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  FileQuestion,
  Loader2,
  Lock,
  LogIn,
  Maximize2,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import OnlineTestEngine from "@/components/tests/OnlineTestEngine";
import { usePlatform } from "@/lib/context/PlatformContext";
import { buildLocalTestLoginUrl } from "@/lib/config/test-links";
import {
  detectBrowserScreenShare,
  loadActiveExamAttempt,
} from "@/lib/services/exam-security";
import {
  getTestPaperDetailApi,
  mapBackendPublicQuestionToFrontend,
} from "@/lib/services/platform-api";
import type { PublicTestQuestion, TestQuestion } from "@/lib/types/platform";

function TestPaperDetailPageInner() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const enrollIntent = searchParams.get("enroll") === "1";
  const addToCartIntent = searchParams.get("action") === "add-to-cart";
  const queryTestId = searchParams.get("testId");

  const {
    currentUser,
    authHydrated,
    testPapers,
    testSeries,
    packages,
    questions,
    cart,
    isTestUnlocked,
    isFreeTestEnrolled,
    enrollInFreeTest,
    addToCart,
    refreshStudentOrders,
  } = usePlatform();
  const [started, setStarted] = useState(false);
  const [loadingPaper, setLoadingPaper] = useState(false);
  const [serverQuestions, setServerQuestions] = useState<PublicTestQuestion[]>(
    []
  );
  const [startError, setStartError] = useState("");
  const [acknowledged, setAcknowledged] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollSuccessMsg, setEnrollSuccessMsg] = useState("");
  const [enrollError, setEnrollError] = useState("");
  const autoEnrollAttemptRef = useRef<string | null>(null);
  const autoResumeAttemptRef = useRef<string | null>(null);

  const testPaper = testPapers.find((t) => t.slug === params.slug);
  const isPaid = Boolean(
    testPaper && (!testPaper.isFree || Number(testPaper.price ?? 0) > 0)
  );
  const isAuthenticated = Boolean(currentUser);
  const freeEnrolled =
    Boolean(testPaper && !isPaid) &&
    Boolean(testPaper && isFreeTestEnrolled(testPaper.id, testPaper.title));
  const unlocked =
    Boolean(currentUser) &&
    Boolean(testPaper) &&
    (currentUser?.role === "admin" ||
      (testPaper ? isTestUnlocked(testPaper) : false));
  const inCart = Boolean(
    testPaper &&
      cart.some(
        (item) => item.id === testPaper.id && item.itemType === "test_paper"
      )
  );

  // Support external add-to-cart redirect intent for Paid tests (?action=add-to-cart)
  useEffect(() => {
    if (
      !authHydrated ||
      !testPaper ||
      !isPaid ||
      !addToCartIntent ||
      unlocked ||
      currentUser?.role === "admin"
    ) {
      return;
    }
    if (queryTestId && queryTestId !== testPaper.id) {
      return;
    }
    addToCart({
      id: testPaper.id,
      itemType: "test_paper",
      title: testPaper.title,
      price: testPaper.price,
      details: `${testPaper.examCategory}${testPaper.examYear ? ` (${testPaper.examYear})` : ""} • ${testPaper.totalQuestions} Qs • ${testPaper.durationMinutes} min`,
    });
    router.replace("/checkout");
  }, [
    authHydrated,
    testPaper,
    isPaid,
    addToCartIntent,
    queryTestId,
    unlocked,
    currentUser,
    addToCart,
    router,
  ]);

  // Enforce mandatory Student Portal login only before accessing FREE/DEMO test URLs;
  // Paid test details match Courses (browse -> Add to Cart -> Checkout -> Login at Checkout).
  useEffect(() => {
    if (!authHydrated || isAuthenticated || !testPaper || isPaid) {
      return;
    }
    router.replace(buildLocalTestLoginUrl(testPaper));
  }, [authHydrated, isAuthenticated, testPaper, isPaid, router]);

  // Automatic deduplicated enrollment after authenticated return with ?enroll=1
  useEffect(() => {
    if (
      !authHydrated ||
      !currentUser ||
      currentUser.role !== "student" ||
      !testPaper ||
      isPaid ||
      !enrollIntent ||
      freeEnrolled
    ) {
      return;
    }

    const attemptKey = `${currentUser.id}::${testPaper.id}`;
    if (autoEnrollAttemptRef.current === attemptKey) return;
    autoEnrollAttemptRef.current = attemptKey;

    setEnrolling(true);
    setEnrollError("");
    void enrollInFreeTest(testPaper)
      .then((res) => {
        if (res.enrolled) {
          setEnrollSuccessMsg("You have successfully enrolled in this test.");
        }
      })
      .catch((err) => {
        setEnrollError(
          err instanceof Error
            ? err.message
            : "Unable to complete test enrollment right now."
        );
      })
      .finally(() => {
        setEnrolling(false);
      });
  }, [
    authHydrated,
    currentUser,
    testPaper,
    isPaid,
    enrollIntent,
    freeEnrolled,
    enrollInFreeTest,
  ]);

  // Auto-resume an unsubmitted active attempt across page refresh so violation counters & timer never reset
  useEffect(() => {
    if (
      !authHydrated ||
      !currentUser ||
      !testPaper ||
      !unlocked ||
      started ||
      loadingPaper
    ) {
      return;
    }
    const resumeKey = `${currentUser.id}::${testPaper.id}`;
    if (autoResumeAttemptRef.current === resumeKey) return;
    const existingAttempt = loadActiveExamAttempt(currentUser.id, testPaper.id);
    if (!existingAttempt) return;

    autoResumeAttemptRef.current = resumeKey;
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(testPaper.id)) {
      setLoadingPaper(true);
      void getTestPaperDetailApi(testPaper.slug)
        .then((detail) => {
          setServerQuestions(
            detail.questions.map(mapBackendPublicQuestionToFrontend)
          );
          setStarted(true);
        })
        .catch((err) => {
          setStartError(
            err instanceof Error
              ? err.message
              : "Unable to restore active exam session."
          );
        })
        .finally(() => {
          setLoadingPaper(false);
        });
    } else {
      setStarted(true);
    }
  }, [authHydrated, currentUser, testPaper, unlocked, started, loadingPaper]);

  const handleManualFreeEnroll = useCallback(async () => {
    if (!testPaper || isPaid || enrolling) return;
    if (!currentUser) {
      router.push(buildLocalTestLoginUrl(testPaper));
      return;
    }
    setEnrolling(true);
    setEnrollError("");
    try {
      const res = await enrollInFreeTest(testPaper);
      if (res.enrolled) {
        setEnrollSuccessMsg("You have successfully enrolled in this test.");
      }
    } catch (err) {
      setEnrollError(
        err instanceof Error
          ? err.message
          : "Unable to enroll in this test right now."
      );
    } finally {
      setEnrolling(false);
    }
  }, [testPaper, enrolling, currentUser, router, enrollInFreeTest]);

  if (!authHydrated) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center max-w-md w-full shadow-sm space-y-3">
          <Loader2 className="w-8 h-8 text-[#0D5EF4] animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#0B1C39]">
            Verifying student authentication &amp; enrollment...
          </p>
        </div>
      </div>
    );
  }

  if (!testPaper) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
        <header className="h-16 bg-[#041F2F] text-white px-4 sm:px-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-lg bg-white overflow-hidden">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers"
                fill
                sizes="36px"
                className="object-contain"
              />
            </div>
            <span className="text-sm font-bold">DualEdge Exam Center</span>
          </Link>
          <Link
            href="/test-papers"
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Test Papers</span>
          </Link>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md w-full shadow-sm space-y-4">
            <FileQuestion className="w-12 h-12 text-[#0D5EF4] mx-auto" />
            <h2 className="text-xl font-bold text-[#0B1C39]">
              Test Paper Not Available
            </h2>
            <p className="text-sm text-[#5C6B7F]">
              This test paper could not be found or is no longer published.
            </p>
            <Link
              href="/test-papers"
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Browse All Test Papers</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isPaid && !currentUser) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 text-center max-w-md w-full shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#0B1C39]">
            Student Login Required
          </h2>
          <p className="text-xs sm:text-sm text-[#5C6B7F]">
            Please sign in on the DualEdge Student Portal to enroll in{" "}
            <strong>{testPaper.title}</strong> and unlock access.
          </p>
          <Link
            href={buildLocalTestLoginUrl(testPaper)}
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-full transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Continue to Student Login</span>
          </Link>
        </div>
      </div>
    );
  }

  const paperQuestions = testPaper.questionIds
    .map((qid) => questions.find((q) => q.id === qid))
    .filter((q): q is TestQuestion => Boolean(q));

  const requestFullscreenImmediate = async (): Promise<boolean> => {
    if (typeof document === "undefined") return false;
    if (document.fullscreenElement) return true;
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        return Boolean(document.fullscreenElement);
      }
      if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        return Boolean(document.fullscreenElement);
      }
    } catch {
      return false;
    }
    return false;
  };

  const handleStartTest = async () => {
    if (!testPaper || loadingPaper) return;
    if (!currentUser) {
      if (!isPaid) {
        router.push(buildLocalTestLoginUrl(testPaper));
      } else {
        addToCart({
          id: testPaper.id,
          itemType: "test_paper",
          title: testPaper.title,
          price: testPaper.price,
          details: `${testPaper.examCategory}${testPaper.examYear ? ` (${testPaper.examYear})` : ""} • ${testPaper.totalQuestions} Qs • ${testPaper.durationMinutes} min`,
        });
        router.push("/checkout");
      }
      return;
    }
    if (currentUser.role !== "admin" && !isTestUnlocked(testPaper)) {
      setStartError(
        !isPaid
          ? "Please complete enrollment before starting this free test."
          : "Please purchase and verify payment before starting this test."
      );
      return;
    }

    const screenCheck = detectBrowserScreenShare();
    if (screenCheck.detected) {
      setStartError(
        "Screen recording or screen sharing detected. Please stop it before starting the test."
      );
      return;
    }

    setStartError("");
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (isPaid && currentUser.role !== "admin" && uuidRegex.test(currentUser.id)) {
      setLoadingPaper(true);
      try {
        const { orders: freshOrders } = await refreshStudentOrders();
        const normalizedTitle = testPaper.title.trim().toLowerCase();
        const hasVerifiedBackendOrder = freshOrders.some(
          (ord) =>
            ord.studentId === currentUser.id &&
            ord.status === "Payment Successful" &&
            ord.payment.verifiedByBackend &&
            ord.items.some((it) => {
              if (
                it.id === testPaper.id ||
                (Boolean(normalizedTitle) &&
                  !it.title.startsWith("Order #") &&
                  it.title.trim().toLowerCase() === normalizedTitle &&
                  it.itemType === "test_paper")
              ) {
                return true;
              }
              if (it.itemType === "test_series") {
                return Boolean(
                  testSeries
                    .find((b) => b.id === it.id)
                    ?.testPaperIds.includes(testPaper.id)
                );
              }
              if (it.itemType === "package") {
                return Boolean(
                  packages
                    .find((p) => p.id === it.id)
                    ?.includedTestIds.includes(testPaper.id)
                );
              }
              return false;
            })
        );
        if (!hasVerifiedBackendOrder) {
          setLoadingPaper(false);
          setStartError(
            "Payment verification required. Please complete purchase before starting this paid test."
          );
          return;
        }
      } catch (err) {
        setLoadingPaper(false);
        setStartError(
          err instanceof Error
            ? err.message
            : "Unable to verify payment status with the server."
        );
        return;
      }
    }

    const fullscreenPromise = requestFullscreenImmediate();

    if (uuidRegex.test(testPaper.id)) {
      setLoadingPaper(true);
      try {
        const [detail] = await Promise.all([
          getTestPaperDetailApi(testPaper.slug),
          fullscreenPromise,
        ]);
        setServerQuestions(
          detail.questions.map(mapBackendPublicQuestionToFrontend)
        );
        setStarted(true);
      } catch (err) {
        setStartError(
          err instanceof Error
            ? err.message
            : "Unable to load test questions from server."
        );
      } finally {
        setLoadingPaper(false);
      }
      return;
    }

    await fullscreenPromise;
    setStarted(true);
  };

  const handleBuy = () => {
    if (unlocked || currentUser?.role === "admin") return;
    addToCart({
      id: testPaper.id,
      itemType: "test_paper",
      title: testPaper.title,
      price: testPaper.price,
      details: `${testPaper.examCategory}${testPaper.examYear ? ` (${testPaper.examYear})` : ""} • ${testPaper.totalQuestions} Qs • ${testPaper.durationMinutes} min`,
    });
    router.push("/checkout");
  };

  if (started && unlocked) {
    return (
      <OnlineTestEngine
        testPaper={testPaper}
        rawQuestions={paperQuestions}
        serverQuestions={serverQuestions}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      {/* Minimal Distraction-Free Exam Lobby Top Bar */}
      <header className="h-16 bg-[#041F2F] text-white px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/test-papers"
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="relative w-9 h-9 rounded-lg bg-white overflow-hidden">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers"
                fill
                sizes="36px"
                className="object-contain"
              />
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="text-sm font-bold">DualEdge Exam Center</div>
              <div className="text-[11px] text-[#60A5FA] font-semibold">
                {testPaper.examCategory}
              </div>
            </div>
          </Link>
        </div>

        <Link
          href="/test-papers"
          className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full transition-colors shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Test Papers</span>
        </Link>
      </header>

      {/* Centered Exam Instructions Lobby */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="bg-white rounded-3xl border border-slate-200 max-w-4xl w-full p-6 sm:p-9 shadow-sm space-y-7">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                  {testPaper.mainCategory} • {testPaper.examCategory}
                </span>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${
                    testPaper.isFree
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {testPaper.isFree
                    ? "Free Diagnostic Test"
                    : `Paid • ₹${testPaper.price}`}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1C39] leading-tight">
                {testPaper.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#5C6B7F]">
                {testPaper.subject || "General"} • Exam Year {testPaper.examYear}
              </p>
            </div>
          </div>

          {/* 4 Exam Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <FileQuestion className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.totalQuestions}
              </div>
              <div className="text-xs text-[#5C6B7F]">Questions</div>
            </div>
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <Award className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.maxMarks}
              </div>
              <div className="text-xs text-[#5C6B7F]">Max Marks</div>
            </div>
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <Clock className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.durationMinutes} min
              </div>
              <div className="text-xs text-[#5C6B7F]">Duration</div>
            </div>
            <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200 p-4 text-center">
              <ShieldCheck className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1.5" />
              <div className="text-xl font-extrabold text-[#0B1C39]">
                {testPaper.difficulty}
              </div>
              <div className="text-xs text-[#5C6B7F]">Difficulty</div>
            </div>
          </div>

          {/* General Instructions */}
          <div className="rounded-2xl bg-[#FAFCFF] border border-slate-200/80 p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1C39]">
              Exam Instructions &amp; CBT Rules
            </h2>
            {testPaper.instructions.length === 0 ? (
              <ul className="space-y-2 text-xs sm:text-sm text-[#5C6B7F]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                  <span>
                    Use the Question Palette on the right to navigate between
                    questions or mark questions for review.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                  <span>
                    The test submits automatically when the countdown timer
                    reaches 00:00.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                  <span>
                    Your score card and detailed explanations unlock
                    immediately after submission.
                  </span>
                </li>
              </ul>
            ) : (
              <ul className="space-y-2 text-xs sm:text-sm text-[#5C6B7F]">
                {testPaper.instructions.map((inst, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Secure Exam Notice */}
          {unlocked && (
            <div className="rounded-2xl bg-[#041F2F] text-white p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#60A5FA]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Exam Security Enabled</span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-200">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Fullscreen mode is required throughout the exam.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Switching tabs or leaving the test counts as a violation.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Three confirmed violations result in automatic submission.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Browser screen-sharing restrictions apply where detectable.
                  </span>
                </li>
              </ul>
            </div>
          )}

          {startError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{startError}</span>
            </div>
          )}

          {/* Start / Enrollment / Purchase Footer */}
          {!isPaid && !currentUser ? (
            <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-[#0D5EF4] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-[#0B1C39]">
                    Student Login Required to Access Free Test
                  </h4>
                  <p className="text-xs text-[#5C6B7F] mt-0.5">
                    Sign in or create a free student account on the DualEdge
                    Student Portal to enroll and start this test.
                  </p>
                </div>
              </div>
              <Link
                href={buildLocalTestLoginUrl(testPaper)}
                className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full shrink-0 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Login to Enroll &amp; Start</span>
              </Link>
            </div>
          ) : unlocked ? (
            <div className="space-y-4">
              {!isPaid && enrollSuccessMsg && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{enrollSuccessMsg}</span>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <label className="inline-flex items-start gap-2.5 text-xs sm:text-sm text-[#5C6B7F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#0D5EF4]"
                  />
                  <span>
                    I have read the instructions and am ready to begin the timed
                    online test.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!acknowledged || loadingPaper}
                  onClick={() => void handleStartTest()}
                  className="inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-55 text-white text-sm font-bold px-7 py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all shrink-0"
                >
                  {loadingPaper ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Access &amp; Loading...</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" />
                      <span>Start Test</span>
                      <PlayCircle className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : !isPaid ? (
            <div className="space-y-3">
              {enrollError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{enrollError}</span>
                </div>
              )}

              <div className="rounded-2xl bg-[#EFF7FF] border border-[#CFE3FF] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#0D5EF4] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-[#0B1C39]">
                      {enrolling
                        ? "Enrolling in Free Test..."
                        : "Enrollment Required Before Starting"}
                    </h4>
                    <p className="text-xs text-[#5C6B7F] mt-0.5">
                      Confirm your free enrollment once to link this test paper to
                      your student account and unlock the Start Test button.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={() => void handleManualFreeEnroll()}
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold px-6 py-3 rounded-full shrink-0 transition-colors"
                >
                  {enrolling ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Enrolling...</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span>Enroll in Free Test</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-amber-950">
                    Paid Test Paper — Purchase Required
                  </h4>
                  <p className="text-xs text-amber-900 mt-0.5">
                    Unlock full access to this mock test and detailed solutions
                    at checkout.
                  </p>
                </div>
              </div>
              {currentUser?.role === "admin" ? (
                <span className="inline-flex items-center gap-1.5 bg-white border border-amber-300 text-amber-900 text-xs font-bold px-5 py-2.5 rounded-full shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Student Account Required</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleBuy}
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full shrink-0 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {inCart
                      ? `In Cart • Go to Checkout (₹${testPaper.price})`
                      : `Buy Test (₹${testPaper.price})`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function TestPaperDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6 text-sm font-semibold text-[#5C6B7F]">
          Loading test paper...
        </div>
      }
    >
      <TestPaperDetailPageInner />
    </Suspense>
  );
}
