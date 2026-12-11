"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import ScrollReveal from "@/components/motion/ScrollReveal";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { StreamType } from "@/lib/types/platform";

const STREAM_OPTIONS: StreamType[] = [
  "Engineering",
  "Medical",
  "Both",
  "Technical Certifications",
];

function SignupPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") ?? "";
  const safeRedirect =
    redirectParam.startsWith("/") && !redirectParam.startsWith("//")
      ? redirectParam
      : "/student/dashboard";
  const { signupStudentWithBackend } = usePlatform();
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

    if (!fullName.trim() || !email.trim() || mobile.replace(/\D/g, "").length < 10) {
      setError("Please enter full name, valid email, and 10-digit mobile number.");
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
      setError("Please accept the Terms & Conditions to create your student account.");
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
    <>
      <PageBanner
        title="Create Student Account"
        breadcrumbLabel="Signup"
        subtitle="Register for your DualEdge Careers Student Portal to track admissions, enroll in courses, and attempt mock tests."
      />

      <section className="py-14 md:py-20 bg-[#FAFCFF]">
        <div className="max-w-xl mx-auto px-4">
          <ScrollReveal variant="scale" duration={0.6} immediate>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_18px_48px_rgba(11,28,57,0.08)] p-7 sm:p-10">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="relative w-16 h-16 rounded-xl border border-slate-100 bg-white overflow-hidden mb-3">
                <Image
                  src="/DEC-logo.png"
                  alt="DualEdge Careers Logo"
                  fill
                  sizes="64px"
                  className="object-contain"
                />
              </div>
              <h2 className="text-2xl font-bold text-[#0B1C39]">
                Create Your Student Account
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F]">
                Zero Missed Opportunities — Start your structured preparation journey
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter student full name"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    WhatsApp Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="10-digit WhatsApp number"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 pr-10 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1C39]"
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
                  <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#0B1C39] mb-2">
                  Select Interested Stream <span className="text-rose-500">*</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STREAM_OPTIONS.map((stream) => (
                    <label
                      key={stream}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold cursor-pointer transition-all ${
                        interestedStream === stream
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0D5EF4]"
                          : "bg-[#F3F6FA] border-slate-200 text-[#0B1C39]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="interestedStream"
                        value={stream}
                        checked={interestedStream === stream}
                        onChange={() => setInterestedStream(stream)}
                        className="accent-[#0D5EF4]"
                      />
                      <span>{stream}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2.5 pt-1 text-xs sm:text-sm text-[#5C6B7F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0D5EF4] shrink-0"
                />
                <span>
                  I accept the DualEdge Careers Terms &amp; Conditions and
                  consent to receive exam alerts, admission updates, and test
                  notifications.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
              >
                <span>{submitting ? "Creating Account..." : "Create Student Account"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-[#5C6B7F]">
              Already have an account?{" "}
              <Link
                href={
                  redirectParam
                    ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
                    : "/login"
                }
                className="font-bold text-[#0D5EF4] hover:underline"
              >
                Sign In
              </Link>
            </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#5C6B7F]">
          Loading registration...
        </div>
      }
    >
      <SignupPageInner />
    </Suspense>
  );
}
