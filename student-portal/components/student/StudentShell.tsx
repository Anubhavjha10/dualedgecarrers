"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  BookOpen,
  ClipboardList,
  ExternalLink,
  FileCheck2,
  FileQuestion,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  Settings,
  ShieldAlert,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { usePlatform } from "@/lib/context/PlatformContext";
import ScrollReveal from "@/components/motion/ScrollReveal";
import { mainSiteHref } from "@/lib/config/portal-config";

const STUDENT_NAV = [
  { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Profile", href: "/student/profile", icon: User },
  {
    label: "Admission Applications",
    href: "/student/applications",
    icon: ClipboardList,
  },
  {
    label: "Apply for Admission",
    href: "/student/apply",
    icon: FileCheck2,
  },
  { label: "My Inquiries", href: "/student/inquiries", icon: MessageSquare },
  { label: "Courses & Packages", href: "/student/courses", icon: BookOpen },
  { label: "Test Papers", href: "/student/test-papers", icon: FileQuestion },
  {
    label: "My Purchased Tests",
    href: "/student/my-tests",
    icon: GraduationCap,
  },
  { label: "My Results", href: "/student/results", icon: Award },
  { label: "Orders & Receipts", href: "/student/orders", icon: Receipt },
  { label: "Certificates", href: "/student/certificates", icon: Award },
  { label: "Notifications", href: "/student/notifications", icon: Bell },
  { label: "Settings", href: "/student/settings", icon: Settings },
];

export default function StudentShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    authHydrated,
    studentProfile,
    notifications,
    logout,
    cart,
  } = usePlatform();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const displayName =
    currentUser?.fullName || studentProfile.fullName || "Student";
  const isAuthenticated = Boolean(currentUser);

  useEffect(() => {
    if (!authHydrated || isAuthenticated) return;
    const currentSearch =
      typeof window !== "undefined" ? window.location.search : "";
    const target = `${pathname}${currentSearch}`;
    router.replace(`/login?redirect=${encodeURIComponent(target)}`);
  }, [authHydrated, isAuthenticated, pathname, router]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="h-screen overflow-hidden flex bg-[#F4F7FB] text-[#0B1C39]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#05283B]/55 lg:hidden"
        />
      )}

      {/* Student Sidebar (Independent Scroll Pane matching AdminShell) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 h-full bg-[#041F2F] text-white flex flex-col shrink-0 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-20 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link
            href="/student/dashboard"
            className="flex items-center gap-2.5 bg-white rounded-xl px-2.5 py-1.5"
          >
            <div className="relative w-9 h-9 shrink-0">
              <Image
                src="/DEC-logo.png"
                alt="DualEdge Careers Logo"
                fill
                sizes="36px"
                className="object-contain"
              />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#0B1C39]">
                DualEdge Careers
              </div>
              <div className="text-[10px] font-bold text-[#0D5EF4]">
                Student Portal
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav
          aria-label="Student Portal Sidebar"
          className="flex-1 overflow-y-auto dark-scrollbar px-3 py-4 space-y-1"
        >
          {STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/student/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#0D5EF4] text-white shadow"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.href === "/student/notifications" && unreadCount > 0 && (
                  <span className="bg-amber-400 text-[#0B1C39] text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 shrink-0">
          <a
            href={mainSiteHref("/")}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Public Website</span>
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-xs font-bold text-rose-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area (Independent Scroll Pane matching AdminShell) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="h-20 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#0B1C39]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#0B1C39] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#5C6B7F] truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/checkout"
              aria-label={`Shopping cart (${cart.length} items)`}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#F4F7FB] border border-slate-200 hover:border-[#0D5EF4] text-[#0B1C39] transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D5EF4] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </Link>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full ${
                isAuthenticated
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              <span>
                {!authHydrated
                  ? "Checking Session..."
                  : isAuthenticated
                    ? "Student Session"
                    : "Sign In Required"}
              </span>
            </span>
            {isAuthenticated && (
              <Link
                href="/student/profile"
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-[#F4F7FB] border border-slate-200 hover:border-[#0D5EF4] transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-[#0D5EF4] text-white text-xs font-bold flex items-center justify-center">
                  {displayName.charAt(0).toUpperCase()}
                </span>
                <span className="hidden md:block text-xs font-bold text-[#0B1C39]">
                  {displayName}
                </span>
              </Link>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto clean-scrollbar">
          <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {!authHydrated ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-semibold text-[#5C6B7F] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0D5EF4]" />
                <span>Verifying student session...</span>
              </div>
            ) : !isAuthenticated ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-4 max-w-lg mx-auto my-8 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-[#0B1C39]">
                  Student Sign-In Required
                </h2>
                <p className="text-xs sm:text-sm text-[#5C6B7F]">
                  Please sign in to access your unlocked test papers, courses, exam results, and admission tracking.
                </p>
                <Link
                  href={`/login?redirect=${encodeURIComponent(pathname)}`}
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Go to Student Login</span>
                </Link>
              </div>
            ) : (
              <ScrollReveal variant="fade" duration={0.45} immediate>
                {children}
              </ScrollReveal>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
