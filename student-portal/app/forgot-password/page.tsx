"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail, Send } from "lucide-react";
import PageBanner from "@/components/sections/PageBanner";
import ScrollReveal from "@/components/motion/ScrollReveal";
import {
  forgotPasswordApi,
  resetPasswordApi,
} from "@/lib/services/platform-api";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [resetToken, setResetToken] = useState("");
  const [devTokenNotice, setDevTokenNotice] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setError("Please enter your registered email address or mobile number.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await forgotPasswordApi(identifier.trim());
      if (res.resetToken) {
        setResetToken(res.resetToken);
        setDevTokenNotice(
          `Reset token generated (expires in ${Math.round(res.expiresInSeconds / 60)} min): ${res.resetToken}`
        );
      } else {
        setDevTokenNotice(res.message);
      }
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process password reset request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken.trim()) {
      setError("Please enter your reset token.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await resetPasswordApi({
        token: resetToken.trim(),
        newPassword,
      });
      setStep("done");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid or expired reset token."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageBanner
        title="Forgot Password"
        breadcrumbLabel="Reset Password"
        subtitle="Reset your DualEdge Careers Student Portal password securely."
      />

      <section className="py-14 md:py-20 bg-[#FAFCFF]">
        <div className="max-w-md mx-auto px-4">
          <ScrollReveal variant="scale" duration={0.6} immediate>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_18px_48px_rgba(11,28,57,0.08)] p-7 sm:p-9">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="relative w-14 h-14 rounded-xl border border-slate-100 bg-white overflow-hidden mb-3">
                  <Image
                    src="/DEC-logo.png"
                    alt="DualEdge Careers Logo"
                    fill
                    sizes="56px"
                    className="object-contain"
                  />
                </div>
                <h2 className="text-2xl font-bold text-[#0B1C39]">
                  Reset Password
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#5C6B7F]">
                  {step === "request"
                    ? "Enter your registered email or mobile number"
                    : step === "reset"
                      ? "Enter your reset token and choose a new password"
                      : "Your password has been updated"}
                </p>
              </div>

              {error && (
                <p className="mb-4 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              {step === "done" ? (
                <div className="text-center space-y-4">
                  <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <p className="text-sm text-[#5C6B7F] leading-relaxed">
                    Your password has been reset successfully. All previous
                    sessions have been signed out — please log in with your new
                    password.
                  </p>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Sign In Now</span>
                  </Link>
                </div>
              ) : step === "reset" ? (
                <form
                  onSubmit={handleResetPassword}
                  className="space-y-4"
                  noValidate
                >
                  {devTokenNotice && (
                    <div className="rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] px-3.5 py-2.5 text-xs text-[#0B1C39] break-all">
                      {devTokenNotice}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                      Reset Token
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={resetToken}
                        onChange={(e) => setResetToken(e.target.value)}
                        placeholder="Paste reset token"
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min. 6 characters"
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                  >
                    <span>
                      {submitting ? "Updating Password..." : "Confirm Password Reset"}
                    </span>
                    <Send className="w-4 h-4" />
                  </button>

                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setStep("request");
                        setError("");
                      }}
                      className="text-xs font-semibold text-[#5C6B7F] hover:text-[#0D5EF4]"
                    >
                      Request a new token
                    </button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={handleRequestReset}
                  className="space-y-4"
                  noValidate
                >
                  <div>
                    <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
                      Registered Email or Mobile Number
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="student@example.com or 10-digit mobile"
                        className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-3 text-sm text-[#0B1C39] focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
                  >
                    <span>
                      {submitting
                        ? "Sending Request..."
                        : "Send Reset Instructions"}
                    </span>
                    <Send className="w-4 h-4" />
                  </button>

                  <div className="pt-3 text-center">
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5C6B7F] hover:text-[#0D5EF4]"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Return to Login</span>
                    </Link>
                  </div>
                </form>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
