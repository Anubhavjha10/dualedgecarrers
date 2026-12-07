"use client";

import React, { useState } from "react";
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
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  Settings,
  User,
  X,
} from "lucide-react";
import { usePlatform } from "@/lib/context/PlatformContext";
import ScrollReveal from "@/components/motion/ScrollReveal";

const STUDENT_NAV = [
  { label: "Overview", href: "/student/dashboard", icon: LayoutDashboard },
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
  const { currentUser, studentProfile, notifications, logout } = usePlatform();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const displayName = currentUser?.fullName || studentProfile.fullName || "Student";

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] text-[#0B1C39]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#05283B]/50 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#05283B] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-20 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link
            href="/"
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
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          {STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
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
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Public Website</span>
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

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Portal Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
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
            <span className="hidden sm:inline-block text-[11px] font-bold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
              {currentUser ? "Student Session" : "Guest View"}
            </span>
            <Link
              href="/student/profile"
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-[#F5F8FC] border border-slate-200 hover:border-[#0D5EF4] transition-colors"
            >
              <span className="w-8 h-8 rounded-full bg-[#0D5EF4] text-white text-xs font-bold flex items-center justify-center">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden md:block text-xs font-bold text-[#0B1C39]">
                {displayName}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ScrollReveal variant="fade" duration={0.45} immediate>
            {children}
          </ScrollReveal>
        </main>
      </div>
    </div>
  );
}
