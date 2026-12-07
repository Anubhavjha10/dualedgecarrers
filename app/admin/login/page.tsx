"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldAlert } from "lucide-react";
import ScrollReveal from "@/components/motion/ScrollReveal";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginWithBackend, loginAsDemoAdminPreview, logout } = usePlatform();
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
      router.push("/admin/dashboard");
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Invalid admin credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDemoPreview = () => {
    loginAsDemoAdminPreview();
    router.push("/admin/dashboard");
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

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>RBAC Protected:</strong> Admin authentication is verified
            server-side via Spring Security JWT and role checks (ADMIN / STAFF).
          </span>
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

        <div className="pt-2 border-t border-slate-100 space-y-3">
          <button
            type="button"
            onClick={handleOpenDemoPreview}
            className="w-full flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold py-3.5 rounded-full shadow-md shadow-[#0D5EF4]/20 transition-all"
          >
            <span>Open Demo Admin Preview</span>
            <ArrowRight className="w-4 h-4" />
          </button>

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
