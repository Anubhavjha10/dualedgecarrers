"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import ScrollReveal from "@/components/motion/ScrollReveal";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function LoginPage() {
  const router = useRouter();
  const { loginWithBackend, loginAsDemoStudent } = usePlatform();
  const [submitting, setSubmitting] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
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
      router.push(backendRole === "STUDENT" ? "/student/dashboard" : "/admin/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid credentials or backend unavailable."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoQuickAccess = () => {
    loginAsDemoStudent();
    router.push("/student/dashboard");
  };

  return (
    <>
      <PageBanner
        title="Student Login"
        breadcrumbLabel="Login"
        subtitle="Access your DualEdge Careers Student Portal for admission tracking, courses, mock tests, and results."
      />

      <section className="py-14 md:py-20 bg-[#FAFCFF]">
        <div className="max-w-md mx-auto px-4">
          <ScrollReveal variant="scale" duration={0.6} immediate>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_18px_48px_rgba(11,28,57,0.08)] p-7 sm:p-9">
            {/* Logo & Heading */}
            <div className="flex flex-col items-center text-center mb-7">
              <div className="relative w-16 h-16 rounded-xl border border-slate-100 bg-white overflow-hidden mb-3">
                <Image
                  src="/DEC-logo.png"
                  alt="DualEdge Careers Logo"
                  fill
                  sizes="64px"
                  className="object-contain"
                />
              </div>
              <h2 className="text-2xl font-bold text-[#0B1C39]">Welcome Back</h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F]">
                Sign in to continue your DualEdge Careers preparation
              </p>
            </div>

            {/* JWT Auth Status */}
            <div className="mb-5 rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#0B1C39]">
              <Info className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-0.5" />
              <span>
                <strong>Spring Security JWT Connected:</strong> Sign in with your
                registered email or phone number and password.
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Email / Mobile Number
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter email or 10-digit mobile"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-3 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-11 py-3 text-sm text-[#0B1C39] placeholder:text-slate-400 focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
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

              <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#5C6B7F]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#0D5EF4] rounded"
                  />
                  <span>Remember Me</span>
                </label>

                <Link
                  href="/forgot-password"
                  className="font-semibold text-[#0D5EF4] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
              >
                <span>{submitting ? "Signing In..." : "Login to Student Portal"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Demo Preview Action */}
            <div className="mt-4">
              <button
                type="button"
                onClick={handleDemoQuickAccess}
                className="w-full flex items-center justify-center gap-2 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs sm:text-sm font-bold py-3 rounded-full transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Explore Demo Student Dashboard</span>
              </button>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-[#5C6B7F]">
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-bold text-[#0D5EF4] hover:underline"
              >
                Create Account
              </Link>
            </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
