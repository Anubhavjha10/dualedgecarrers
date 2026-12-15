"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
} from "lucide-react";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { StreamType } from "@/lib/types/platform";
import { mainSiteHref } from "@/lib/config/portal-config";

const STREAM_OPTIONS: { value: StreamType; label: string }[] = [
  { value: "Engineering", label: "Engineering" },
  { value: "Medical", label: "Medical" },
  { value: "Both", label: "Both (PCMB)" },
  { value: "Technical Certifications", label: "Technical" },
];

function SignupPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") ?? "";
  const testIdParam = searchParams.get("testId") ?? "";
  const { signupStudentWithBackend, testPapers } = usePlatform();
  const matchedTestById = testIdParam
    ? testPapers.find((t) => t.id === testIdParam || t.slug === testIdParam)
    : undefined;
  const rawSafeRedirect =
    redirectParam.startsWith("/") && !redirectParam.startsWith("//")
      ? redirectParam
      : "";
  const targetTestRedirect =
    rawSafeRedirect ||
    (matchedTestById
      ? matchedTestById.isFree && Number(matchedTestById.price ?? 0) === 0
        ? `/test-papers/${encodeURIComponent(matchedTestById.slug)}?enroll=1`
        : `/test-papers/${encodeURIComponent(matchedTestById.slug)}`
      : "");
  const safeRedirect = targetTestRedirect || "/student/dashboard";
  const authQuery = new URLSearchParams();
  if (targetTestRedirect) authQuery.set("redirect", targetTestRedirect);
  if (testIdParam) authQuery.set("testId", testIdParam);
  const authQueryString = authQuery.toString();
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [interestedStream, setInterestedStream] =
    useState<StreamType>("Engineering");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !fullName.trim() ||
      !email.trim() ||
      mobile.replace(/\D/g, "").length < 10
    ) {
      setError(
        "Please enter full name, valid email, and 10-digit mobile number."
      );
      return;
    }
    if (whatsapp.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10-digit WhatsApp number.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }
    if (!acceptTerms) {
      setError(
        "Please accept the Terms & Conditions to create your student account."
      );
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await signupStudentWithBackend({
        fullName: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        whatsapp: whatsapp.trim(),
        password,
        interestedStream,
      });
      router.push(safeRedirect);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F5F8FD] text-[#0B1C39]">
      {/* Left Brand Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:w-[40%] h-full bg-[#041F2F] text-white p-10 flex-col justify-between relative overflow-hidden shrink-0">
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
                Student Registration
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

        <div className="relative z-10 space-y-5 max-w-md">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wider uppercase text-blue-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Free Student Account</span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
            Create your account in under 60 seconds.
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            Unlock free diagnostic tests, purchase mock test series, save your scorecards, and track admission applications effortlessly.
          </p>

          <div className="space-y-2.5 pt-2 text-xs sm:text-sm text-slate-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Instant access to free &amp; purchased mock tests</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Award className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Saved exam history, accuracy &amp; detailed solutions</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          Already registered?{" "}
          <Link
            href={
              redirectParam
                ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
                : "/login"
            }
            className="text-white font-bold hover:underline"
          >
            Sign in here →
          </Link>
        </div>
      </aside>

      {/* Right Compact Form Panel (Fits 100vh on desktop without scrolling) */}
      <main className="flex-1 h-full flex flex-col justify-center items-center p-3 sm:p-6 overflow-y-auto clean-scrollbar">
        {/* Mobile Top Bar */}
        <div className="w-full max-w-lg flex items-center justify-between mb-3 lg:hidden">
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

        <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200/90 shadow-[0_18px_48px_rgba(11,28,57,0.08)] p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1C39]">
                Create Student Account
              </h2>
              <p className="text-xs text-[#5C6B7F]">
                Fill in your details to access mock tests, courses &amp; admissions.
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#0D5EF4] bg-[#EFF7FF] px-2.5 py-1 rounded-full">
              Student Signup
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0B1C39] mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Student full name"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B1C39] mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B1C39] mb-1">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-[#0B1C39]">
                    WhatsApp Number <span className="text-rose-500">*</span>
                  </label>
                  {mobile.trim() && whatsapp !== mobile && (
                    <button
                      type="button"
                      onClick={() => setWhatsapp(mobile)}
                      className="text-[10px] font-bold text-[#0D5EF4] hover:underline"
                    >
                      Same as mobile
                    </button>
                  )}
                </div>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="10-digit WhatsApp"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B1C39] mb-1">
                  Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 chars"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 pr-9 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1C39]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B1C39] mb-1">
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#0B1C39] mb-1.5">
                Interested Stream <span className="text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STREAM_OPTIONS.map((stream) => {
                  const selected = interestedStream === stream.value;
                  return (
                    <button
                      key={stream.value}
                      type="button"
                      onClick={() => setInterestedStream(stream.value)}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition-all text-center truncate ${
                        selected
                          ? "bg-[#0D5EF4] border-[#0D5EF4] text-white shadow-xs"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39] hover:border-[#0D5EF4]"
                      }`}
                    >
                      {stream.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-2 pt-0.5 text-[11px] sm:text-xs text-[#5C6B7F] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 w-3.5 h-3.5 accent-[#0D5EF4] shrink-0"
              />
              <span>
                I agree to the DualEdge Careers Terms &amp; Conditions and consent to receive exam &amp; admission updates.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3 rounded-xl shadow-md shadow-[#0D5EF4]/20 transition-all"
            >
              <span>
                {submitting ? "Creating Account..." : "Create Student Account"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center text-xs sm:text-sm text-[#5C6B7F]">
            Already have an account?{" "}
            <Link
              href={authQueryString ? `/login?${authQueryString}` : "/login"}
              className="font-bold text-[#0D5EF4] hover:underline"
            >
              Sign In
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex items-center justify-center bg-[#F5F8FD] text-sm font-semibold text-[#5C6B7F]">
          Loading registration...
        </div>
      }
    >
      <SignupPageInner />
    </Suspense>
  );
}
