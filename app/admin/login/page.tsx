"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import ScrollReveal from "@/components/motion/ScrollReveal";
import { usePlatform } from "@/lib/context/PlatformContext";

function AdminLoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") ?? "";
  const safeRedirect =
    redirectParam.startsWith("/admin/") &&
    !redirectParam.startsWith("/admin/login")
      ? redirectParam
      : "/admin/dashboard";
  const { loginWithBackend, logout } = usePlatform();
  const [submitting, setSubmitting] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setNotice("Please enter your admin email and password.");
      return;
    }
    setNotice("");
    setSubmitting(true);
    try {
      const { backendRole } = await loginWithBackend({
        identifier: email.trim(),
        password,
        rememberMe: true,
      });
      if (backendRole !== "ADMIN" && backendRole !== "STAFF") {
        logout();
        setNotice("Access denied: this account does not have Admin or Staff role.");
        return;
      }
      router.push(safeRedirect);
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Invalid admin credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05283B] flex items-center justify-center p-4">
      <ScrollReveal variant="scale" duration={0.55} immediate className="max-w-md w-full">
        <div className="bg-white rounded-3xl p-7 sm:p-9 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="relative w-16 h-16 rounded-xl border border-slate-100 bg-white overflow-hidden mb-3">
            <Image
              src="/DEC-logo.png"
              alt="DualEdge Careers Logo"
              fill
              sizes="64px"
              className="object-contain"
            />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
            Restricted Admin Portal
          </span>
          <h1 className="mt-1 text-2xl font-bold text-[#0B1C39]">
            Administrator Sign In
          </h1>
        </div>

        {notice && (
          <div className="rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] p-3.5 text-xs font-semibold text-[#0B1C39]">
            {notice}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#0B1C39] mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Authorized admin email"
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-4 py-3 text-sm focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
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
                placeholder="Enter password"
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 pl-10 pr-11 py-3 text-sm focus:bg-white focus:border-[#0D5EF4] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#0B1C39] hover:bg-[#05283B] disabled:opacity-60 text-white text-sm font-bold py-3.5 rounded-full transition-colors"
          >
            {submitting ? "Verifying..." : "Sign In to Admin Portal"}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100">
          <div className="text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-[#5C6B7F] hover:text-[#0D5EF4]"
            >
              ← Return to Public Website
            </Link>
          </div>
        </div>
        </div>
      </ScrollReveal>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#05283B] flex items-center justify-center text-white text-sm font-semibold">
          Loading admin login...
        </div>
      }
    >
      <AdminLoginInner />
    </Suspense>
  );
}
