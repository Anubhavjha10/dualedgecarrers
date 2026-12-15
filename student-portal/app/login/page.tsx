"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { usePlatform } from "@/lib/context/PlatformContext";
import { mainSiteHref } from "@/lib/config/portal-config";

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") ?? "";
  const testIdParam = searchParams.get("testId") ?? "";
  const { loginWithBackend, testPapers, currentUser, authHydrated } =
    usePlatform();
  const matchedTestById = testIdParam
    ? testPapers.find((t) => t.id === testIdParam || t.slug === testIdParam)
    : undefined;
  const rawSafeRedirect =
    redirectParam.startsWith("/") && !redirectParam.startsWith("//")
      ? redirectParam
      : "";
  const safeRedirect =
    rawSafeRedirect ||
    (matchedTestById
      ? matchedTestById.isFree && Number(matchedTestById.price ?? 0) === 0
        ? `/test-papers/${encodeURIComponent(matchedTestById.slug)}?enroll=1`
        : `/test-papers/${encodeURIComponent(matchedTestById.slug)}`
      : "");
  const authQuery = new URLSearchParams();
  if (safeRedirect) authQuery.set("redirect", safeRedirect);
  if (testIdParam) authQuery.set("testId", testIdParam);
  const authQueryString = authQuery.toString();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authHydrated && currentUser?.role === "student" && safeRedirect) {
      router.replace(safeRedirect);
    }
  }, [authHydrated, currentUser, safeRedirect, router]);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError("Please enter your email or mobile number and password.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const { backendRole } = await loginWithBackend({
        identifier: identifier.trim(),
        password,
        rememberMe,
      });
      if (safeRedirect) {
        router.push(safeRedirect);
      } else if (backendRole === "STUDENT") {
        router.push("/student/dashboard");
      } else {
        window.location.href = mainSiteHref("/admin/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid email, mobile number, or password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F5F8FD] text-[#0B1C39]">
      {/* Left Brand Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:w-[44%] h-full bg-[#041F2F] text-white p-10 flex-col justify-between relative overflow-hidden shrink-0">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#0D5EF4]/20 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -left-24 -bottom-24 w-72 h-72 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <a
            href={mainSiteHref("/")}
            className="inline-flex items-center gap-2.5 bg-white rounded-xl px-3 py-1.5 shadow-sm"
          >
            <div className="relative w-8 h-8 shrink-0">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers Logo"
                fill
                sizes="32px"
                className="object-contain"
              />
            </div>
            <div className="leading-tight">
              <div className="text-xs font-extrabold text-[#0B1C39]">
                DualEdge Careers
              </div>
              <div className="text-[10px] font-bold text-[#0D5EF4]">
                Student Portal
              </div>
            </div>
          </a>

          <a
            href={mainSiteHref("/")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </a>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wider uppercase text-blue-200">
            Zero Missed Opportunities
          </div>

          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight">
            Sign in to attempt mock tests &amp; track your admissions.
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            Access your unlocked Engineering &amp; Medical test papers, instant scorecards, enrolled courses, and counseling milestones in one place.
          </p>

          <div className="space-y-3 pt-2 text-xs sm:text-sm text-slate-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Fullscreen CBT mock tests with instant explanations</span>
            </div>
            <div className="flex items-center gap-2.5">
              <BookOpenCheck className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span>All purchased courses, tests &amp; orders synced</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Award className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Real-time application &amp; counseling status tracking</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          Need help signing in? Call Helpline{" "}
          <span className="text-white font-semibold">+91 82871 14669</span>
        </div>
      </aside>

      {/* Right Login Card Container */}
      <main className="flex-1 h-full flex flex-col justify-center items-center p-4 sm:p-8 overflow-y-auto clean-scrollbar">
        {/* Mobile Top Bar */}
        <div className="w-full max-w-md flex items-center justify-between mb-4 lg:hidden">
          <a href={mainSiteHref("/")} className="inline-flex items-center gap-2">
            <div className="relative w-8 h-8 rounded-lg border border-slate-200 bg-white overflow-hidden">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers Logo"
                fill
                sizes="32px"
                className="object-contain"
              />
            </div>
            <span className="text-sm font-bold text-[#0B1C39]">
              DualEdge Careers
            </span>
          </a>
          <a
            href={mainSiteHref("/")}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0D5EF4] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </a>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 shadow-[0_18px_48px_rgba(11,28,57,0.08)] p-6 sm:p-8 space-y-5">
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#0D5EF4] bg-[#EFF7FF] px-3 py-1 rounded-full">
              Student Login
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold text-[#0B1C39]">
              Welcome Back
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F]">
              Sign in with your email or mobile number to continue.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                Email or Mobile Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="student@example.com or 10-digit mobile"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-11 py-2.5 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1C39] p-1"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#5C6B7F] font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[#0D5EF4] rounded"
                />
                <span>Keep me signed in</span>
              </label>

              <Link
                href="/forgot-password"
                className="font-bold text-[#0D5EF4] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3 rounded-xl shadow-md shadow-[#0D5EF4]/20 transition-all"
            >
              <span>
                {submitting ? "Signing In..." : "Login to Student Portal"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center text-xs sm:text-sm text-[#5C6B7F]">
            New to DualEdge Careers?{" "}
            <Link
              href={authQueryString ? `/signup?${authQueryString}` : "/signup"}
              className="font-bold text-[#0D5EF4] hover:underline"
            >
              Create Student Account
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex items-center justify-center bg-[#F5F8FD] text-sm font-semibold text-[#5C6B7F]">
          Loading login...
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
