"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  ClipboardList,
  ExternalLink,
  FileQuestion,
  FolderTree,
  Globe,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Receipt,
  Settings,
  ShieldAlert,
  Tag,
  Users,
  X,
} from "lucide-react";
import { usePlatform } from "@/lib/context/PlatformContext";
import ScrollReveal from "@/components/motion/ScrollReveal";

const ADMIN_NAV = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/admin/students", icon: Users },
  {
    label: "Admission Inquiries",
    href: "/admin/inquiries",
    icon: MessageSquare,
  },
  {
    label: "Admission Applications",
    href: "/admin/applications",
    icon: ClipboardList,
  },
  { label: "Courses Management", href: "/admin/courses", icon: BookOpen },
  {
    label: "Course Categories",
    href: "/admin/course-categories",
    icon: FolderTree,
  },
  { label: "Packages Management", href: "/admin/packages", icon: Package },
  { label: "Tests & Series", href: "/admin/tests", icon: FileQuestion },
  { label: "Orders & Payments", href: "/admin/orders", icon: Receipt },
  { label: "Coupons", href: "/admin/coupons", icon: Tag },
  { label: "Results & Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Notifications", href: "/admin/notifications", icon: Bell },
  { label: "Website Content", href: "/admin/website-content", icon: Globe },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminShell({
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
  const { currentUser, authHydrated, logout } = usePlatform();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAuthorizedAdmin = Boolean(currentUser && currentUser.role === "admin");

  useEffect(() => {
    if (!authHydrated || isAuthorizedAdmin) return;
    const currentSearch =
      typeof window !== "undefined" ? window.location.search : "";
    const target = `${pathname}${currentSearch}`;
    router.replace(`/admin/login?redirect=${encodeURIComponent(target)}`);
  }, [authHydrated, isAuthorizedAdmin, pathname, router]);

  const handleLogout = () => {
    logout();
    router.push("/admin/login");
  };

  return (
    <div className="h-screen overflow-hidden flex bg-[#F4F7FB] text-[#0B1C39]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#05283B]/55 lg:hidden"
        />
      )}

      {/* Admin Sidebar (Independent Scroll Pane) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 h-full bg-[#041F2F] text-white flex flex-col shrink-0 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-20 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link
            href="/admin/dashboard"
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
                DualEdge Admin
              </div>
              <div className="text-[10px] font-bold text-[#0D5EF4]">
                Control Center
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
          aria-label="Admin Sidebar"
          className="flex-1 overflow-y-auto dark-scrollbar px-3 py-4 space-y-1"
        >
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`) ||
              (item.href === "/admin/tests" &&
                (pathname.startsWith("/admin/question-bank") ||
                  pathname.startsWith("/admin/test-series") ||
                  pathname.startsWith("/admin/test-categories")));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-colors ${
                  active
                    ? "bg-[#0D5EF4] text-white shadow"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 shrink-0">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Public Website</span>
          </Link>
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

      {/* Main Content (Independent Scroll Pane) */}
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
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full ${
                isAuthorizedAdmin
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {!authHydrated
                  ? "Checking Session..."
                  : isAuthorizedAdmin
                    ? "Admin Session"
                    : "Sign In Required"}
              </span>
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto clean-scrollbar">
          <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {!authHydrated ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-semibold text-[#5C6B7F] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0D5EF4]" />
                <span>Verifying admin session...</span>
              </div>
            ) : !isAuthorizedAdmin ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-4 max-w-lg mx-auto my-8 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-[#0B1C39]">
                  Admin Sign-In Required
                </h2>
                <p className="text-xs sm:text-sm text-[#5C6B7F]">
                  Your admin session expired or you haven&apos;t signed in yet. Sign in to load and save test papers, courses, and inquiries.
                </p>
                <Link
                  href={`/admin/login?redirect=${encodeURIComponent(pathname)}`}
                  className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Go to Admin Login</span>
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
